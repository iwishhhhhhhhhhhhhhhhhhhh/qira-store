import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { supabaseAdmin } from "@/lib/supabase-admin";

/*
 * Sesi dashboard admin.
 * Cookie berisi "<id sesi>.<kedaluwarsa>.<tanda tangan HMAC>". Setiap sesi
 * juga dicatat di tabel admin_sessions, jadi tombol Keluar benar-benar
 * mematikan sesi itu (cookie curian tidak bisa dipakai lagi).
 */

const COOKIE_NAME = "qira_admin_session";
const SESSION_DURATION = 8 * 60 * 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class AdminSessionStoreError extends Error {}

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error(
      "ADMIN_SESSION_SECRET harus diisi dengan secret minimal 32 karakter."
    );
  }

  return secret;
}

function sign(value: string) {
  return createHmac("sha256", getSecret())
    .update(value)
    .digest("hex");
}

/** Membuat sesi baru (dicatat di database) dan mengembalikan isi cookie. */
export async function createAdminToken() {
  const expiresAt = Math.floor(Date.now() / 1000) + SESSION_DURATION;

  const { data, error } = await supabaseAdmin
    .from("admin_sessions")
    .insert({ expires_at: new Date(expiresAt * 1000).toISOString() })
    .select("id")
    .single();

  if (error || !data) {
    throw new AdminSessionStoreError(
      `Tabel admin_sessions belum siap (${error?.message ?? "tanpa data"}). Jalankan supabase/security.sql.`
    );
  }

  const payload = `${data.id}.${expiresAt}`;
  return `${payload}.${sign(payload)}`;
}

/** Membaca token dan memeriksa tanda tangan + masa berlaku (tanpa database). */
function parseToken(token: string) {
  const [id, expires, signature, ...extra] = token.split(".");

  if (!id || !expires || !signature || extra.length > 0 || !UUID.test(id)) {
    return null;
  }

  const expiresAt = Number(expires);

  if (!Number.isSafeInteger(expiresAt) || expiresAt <= Math.floor(Date.now() / 1000)) {
    return null;
  }

  const expected = Buffer.from(sign(`${id}.${expires}`), "hex");
  const received = Buffer.from(signature, "hex");

  if (received.length !== expected.length || !timingSafeEqual(received, expected)) {
    return null;
  }

  return { id };
}

export async function isAdminAuthenticated() {
  const cookieStore = await cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;

  if (!token) return false;

  try {
    const parsed = parseToken(token);
    if (!parsed) return false;

    // Sesi harus masih ada dan belum dicabut.
    const { data, error } = await supabaseAdmin
      .from("admin_sessions")
      .select("id")
      .eq("id", parsed.id)
      .is("revoked_at", null)
      .gt("expires_at", new Date().toISOString())
      .maybeSingle();

    if (error) {
      console.error("Gagal memeriksa sesi admin:", error.message);
      return false;
    }
    return Boolean(data);
  } catch {
    return false;
  }
}

/** Mencabut sesi dari cookie ini (dipakai saat admin menekan Keluar). */
export async function revokeAdminSession(token: string | undefined) {
  if (!token) return;

  try {
    const parsed = parseToken(token);
    if (!parsed) return;

    await supabaseAdmin
      .from("admin_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("id", parsed.id);
  } catch (error) {
    console.error("Gagal mencabut sesi admin:", error);
  }
}

export { COOKIE_NAME, SESSION_DURATION };
