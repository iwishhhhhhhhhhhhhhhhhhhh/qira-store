import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCurrentUser } from "@/lib/supabase/server";
import { getProfile, isMissingTable } from "@/lib/account";
import { normalizeUsername, passwordProblem, usernameProblem } from "@/lib/account-rules";

export const runtime = "nodejs";

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/*
 * Melengkapi akun setelah daftar dengan Google: simpan username dan pasang
 * password, supaya berikutnya user juga bisa masuk tanpa Google.
 * Email selalu diambil dari akun Google (tidak bisa diubah user).
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sesi kamu sudah berakhir. Silakan daftar lagi dengan Google.", 401);
  if (!user.email) return fail("Akun ini tidak punya email. Silakan daftar dengan akun Google.");

  if (await getProfile(user.id)) return NextResponse.json({ ok: true });

  const body = await request.json().catch(() => null);
  const username = normalizeUsername(String(body?.username ?? ""));
  const password = String(body?.password ?? "");
  const fullName = String(body?.fullName ?? "").trim().slice(0, 100);

  const problem = usernameProblem(username) ?? passwordProblem(password);
  if (problem) return fail(problem);
  if (!fullName) return fail("Nama lengkap wajib diisi.");

  // 1) Simpan profil dulu (username unik dicek database).
  const { error: insertError } = await supabaseAdmin
    .from("profiles")
    .insert({ id: user.id, username, email: user.email.toLowerCase(), full_name: fullName });

  if (insertError) {
    if (insertError.code === "23505") return fail("Username sudah dipakai. Coba yang lain.", 409);
    if (isMissingTable(insertError)) {
      console.error("Tabel profiles belum dibuat. Jalankan supabase/profiles.sql.");
      return fail("Pendaftaran sedang tidak tersedia. Coba lagi nanti.", 503);
    }
    console.error("Gagal menyimpan profil:", insertError.message);
    return fail("Gagal menyimpan akun. Coba lagi.", 500);
  }

  // 2) Pasang password. Gagal -> profil dibatalkan supaya bisa diulang.
  const { error: passwordError } = await supabaseAdmin.auth.admin.updateUserById(user.id, {
    password,
    user_metadata: { ...user.user_metadata, username, full_name: fullName },
  });

  if (passwordError) {
    await supabaseAdmin.from("profiles").delete().eq("id", user.id);
    console.error("Gagal memasang password:", passwordError.message);
    const weak = /weak|password/i.test(passwordError.message);
    return fail(weak ? "Password terlalu lemah. Pakai kombinasi huruf, angka, dan simbol." : "Gagal menyimpan password. Coba lagi.", weak ? 400 : 500);
  }

  return NextResponse.json({ ok: true });
}
