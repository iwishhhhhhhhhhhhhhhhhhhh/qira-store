import { supabaseAdmin } from "@/lib/supabase-admin";

/*
 * Profil akun user (tabel public.profiles). Akun dianggap "lengkap" kalau
 * sudah punya username & password; sebelum itu user diarahkan ke
 * /lengkapi-akun. Hanya dipakai di server.
 */

export type Profile = {
  id: string;
  username: string;
  email: string;
  full_name: string | null;
};

const MISSING_TABLE = new Set(["42P01", "PGRST205"]);

export function isMissingTable(error: { code?: string } | null | undefined) {
  return Boolean(error?.code && MISSING_TABLE.has(error.code));
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("id, username, email, full_name")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    console.error(
      isMissingTable(error)
        ? "Tabel profiles belum dibuat. Jalankan supabase/profiles.sql di Supabase."
        : `Gagal membaca profil: ${error.message}`
    );
    return null;
  }
  return (data as Profile | null) ?? null;
}

/** Halaman lengkapi akun (username & password), lalu kembali ke `next`. */
export function completeAccountHref(next: string) {
  return `/lengkapi-akun?next=${encodeURIComponent(next)}`;
}

/**
 * Username atau email -> email akun (atau null jika tidak ada).
 * Username dicari di server supaya email pemiliknya tidak terbuka ke browser.
 */
export async function findAccountEmail(identifier: string): Promise<string | null> {
  const value = identifier.trim().toLowerCase();
  if (!value) return null;
  if (value.includes("@")) return value;

  const { data, error } = await supabaseAdmin
    .from("profiles")
    .select("email")
    .eq("username", value)
    .maybeSingle();
  if (error) console.error("Gagal mencari username:", error.message);
  return data?.email ?? null;
}
