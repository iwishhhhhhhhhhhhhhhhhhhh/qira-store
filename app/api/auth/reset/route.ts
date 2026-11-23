import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { findAccountEmail } from "@/lib/account";
import { normalizeUsername, passwordProblem } from "@/lib/account-rules";
import { TOO_MANY, allow, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const BAD_CODE = "Kode salah atau sudah kedaluwarsa. Minta kode baru lalu coba lagi.";

/*
 * Lupa password, langkah 2: cek kode dari email, lalu simpan password baru.
 * Kode yang benar membuat sesi login (cookie), jadi setelah ini user
 * langsung masuk ke akunnya.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const identifier = normalizeUsername(String(body?.identifier ?? ""));
  const code = String(body?.code ?? "").replace(/\D/g, "");
  const password = String(body?.password ?? "");

  if (!/^\d{6,10}$/.test(code)) {
    return NextResponse.json({ error: "Masukkan kode verifikasi dari email." }, { status: 400 });
  }
  const problem = passwordProblem(password);
  if (problem) return NextResponse.json({ error: problem }, { status: 400 });

  // Kode 6 digit: batasi tebakan per IP dan per akun.
  if (!(await allow("resetIp", clientIp(request))) || !(await allow("resetAccount", identifier))) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }

  const email = await findAccountEmail(identifier);
  if (!email) return NextResponse.json({ error: BAD_CODE }, { status: 400 });

  const supabase = await createSupabaseServer();
  const { error: verifyError } = await supabase.auth.verifyOtp({ email, token: code, type: "recovery" });

  if (verifyError) {
    const text = verifyError.message.toLowerCase();
    if (verifyError.status === 429 || text.includes("rate limit")) {
      return NextResponse.json({ error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
    }
    return NextResponse.json({ error: BAD_CODE }, { status: 400 });
  }

  const { error: updateError } = await supabase.auth.updateUser({ password });

  if (updateError) {
    // Kode sudah terpakai dan user sudah masuk; password lama tetap berlaku.
    if (updateError.code === "same_password") {
      return NextResponse.json({ ok: true, samePassword: true });
    }
    console.error("Gagal menyimpan password baru:", updateError.message);
    return NextResponse.json({ error: "Password belum bisa disimpan. Coba lagi." }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
