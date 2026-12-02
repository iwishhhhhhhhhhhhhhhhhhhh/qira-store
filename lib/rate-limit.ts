import { createHash } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";

/*
 * Batas percobaan (rate limit) yang disimpan di Supabase, supaya tetap
 * berlaku walau website berjalan di banyak server sekaligus.
 * Jika tabel belum dibuat (supabase/security.sql), dipakai cadangan di
 * memori server ini saja, supaya website tetap berjalan.
 */

type Rule = { max: number; windowSeconds: number };

export const LIMITS = {
  loginIp: { max: 20, windowSeconds: 15 * 60 },
  loginAccount: { max: 8, windowSeconds: 15 * 60 },
  forgotIp: { max: 10, windowSeconds: 60 * 60 },
  forgotAccount: { max: 3, windowSeconds: 15 * 60 },
  resetIp: { max: 20, windowSeconds: 15 * 60 },
  resetAccount: { max: 5, windowSeconds: 15 * 60 },
  adminLoginIp: { max: 5, windowSeconds: 15 * 60 },
  trackIp: { max: 120, windowSeconds: 60 },
  sellUser: { max: 10, windowSeconds: 60 * 60 },
  reviewUser: { max: 10, windowSeconds: 60 * 60 },
} satisfies Record<string, Rule>;

const memory = new Map<string, { hits: number; resetAt: number }>();
let warned = false;

function memoryHit(key: string, rule: Rule) {
  const now = Date.now();
  const entry = memory.get(key);
  if (!entry || entry.resetAt <= now) {
    memory.set(key, { hits: 1, resetAt: now + rule.windowSeconds * 1000 });
    if (memory.size > 5000) {
      for (const [k, v] of memory) if (v.resetAt <= now) memory.delete(k);
    }
    return true;
  }
  entry.hits += 1;
  return entry.hits <= rule.max;
}

/** Catat 1 percobaan. true = boleh lanjut, false = sudah melewati batas. */
export async function allow(name: keyof typeof LIMITS, subject: string) {
  const rule = LIMITS[name];
  // Simpan hash, bukan email/IP asli.
  const key = `${name}:${createHash("sha256").update(subject.toLowerCase()).digest("hex").slice(0, 32)}`;

  const { data, error } = await supabaseAdmin.rpc("hit_rate_limit", {
    p_key: key,
    p_max: rule.max,
    p_window_seconds: rule.windowSeconds,
  });

  if (error) {
    if (!warned) {
      warned = true;
      console.error(`Rate limit Supabase belum aktif (${error.message}). Jalankan supabase/security.sql. Sementara memakai batas di memori.`);
    }
    return memoryHit(key, rule);
  }
  return data === true;
}

/** Alamat IP pengunjung (dari header proxy hosting). */
export function clientIp(request: Request) {
  return (
    request.headers.get("x-real-ip")?.trim() ||
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "unknown"
  );
}

export const TOO_MANY = "Terlalu banyak percobaan. Tunggu beberapa menit lalu coba lagi.";
