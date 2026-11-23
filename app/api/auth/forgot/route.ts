import { NextResponse } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { findAccountEmail } from "@/lib/account";
import { USERNAME_PATTERN, normalizeUsername } from "@/lib/account-rules";
import { TOO_MANY, allow, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

/*
 * Lupa password, langkah 1: kirim kode verifikasi ke email akun.
 * Jawaban selalu sama (berhasil) walau akun tidak ada, supaya orang lain
 * tidak bisa menebak username/email mana yang terdaftar.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const identifier = normalizeUsername(String(body?.identifier ?? ""));

  if (!identifier) {
    return NextResponse.json({ error: "Isi username atau email akunmu." }, { status: 400 });
  }
  if (!(await allow("forgotIp", clientIp(request)))) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }
  if (!identifier.includes("@") && !USERNAME_PATTERN.test(identifier)) {
    return NextResponse.json({ ok: true });
  }

  // Dihitung sebelum dicek ada/tidaknya akun, supaya jawabannya sama untuk
  // akun yang ada maupun tidak.
  if (!(await allow("forgotAccount", identifier))) {
    return NextResponse.json({ error: "Kode baru saja dikirim. Tunggu beberapa menit sebelum minta kode lagi." }, { status: 429 });
  }

  const email = await findAccountEmail(identifier);
  if (!email) return NextResponse.json({ ok: true });

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.resetPasswordForEmail(email);

  // Jawaban tetap "berhasil" walau Supabase menolak (mis. batas email),
  // supaya tidak membocorkan akun mana yang ada.
  if (error) console.error("Gagal mengirim email reset password:", error.message);

  return NextResponse.json({ ok: true });
}
