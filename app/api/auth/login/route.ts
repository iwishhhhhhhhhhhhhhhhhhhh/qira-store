import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { createSupabaseServer } from "@/lib/supabase/server";
import { USERNAME_PATTERN, normalizeUsername } from "@/lib/account-rules";
import { TOO_MANY, allow, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

const WRONG = "Username/email atau password salah.";

/*
 * Masuk dengan username ATAU email + password. Username dicari di server
 * (bukan di browser), jadi email pemilik username tidak pernah terbuka.
 * Sesi login disimpan sebagai cookie oleh klien Supabase server.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const identifier = normalizeUsername(String(body?.identifier ?? ""));
  const password = String(body?.password ?? "");

  if (!identifier || !password) {
    return NextResponse.json({ error: "Isi username/email dan password." }, { status: 400 });
  }

  // Batasi tebak-tebakan password: per alamat IP dan per akun.
  if (!(await allow("loginIp", clientIp(request))) || !(await allow("loginAccount", identifier))) {
    return NextResponse.json({ error: TOO_MANY }, { status: 429 });
  }

  let email = identifier;

  if (!identifier.includes("@")) {
    if (!USERNAME_PATTERN.test(identifier)) {
      return NextResponse.json({ error: WRONG }, { status: 401 });
    }
    const { data, error } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("username", identifier)
      .maybeSingle();

    if (error) console.error("Gagal mencari username:", error.message);
    if (!data?.email) {
      return NextResponse.json({ error: WRONG }, { status: 401 });
    }
    email = data.email;
  }

  const supabase = await createSupabaseServer();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

  if (error) {
    const text = error.message.toLowerCase();
    if (text.includes("rate limit") || text.includes("too many")) {
      return NextResponse.json({ error: "Terlalu banyak percobaan. Tunggu sebentar lalu coba lagi." }, { status: 429 });
    }
    if (text.includes("email logins are disabled") || text.includes("provider")) {
      console.error("Login password ditolak Supabase:", error.message);
      return NextResponse.json({ error: "Masuk dengan password sedang tidak tersedia. Silakan masuk dengan Google." }, { status: 503 });
    }
    return NextResponse.json({ error: WRONG }, { status: 401 });
  }

  return NextResponse.json({ ok: true });
}
