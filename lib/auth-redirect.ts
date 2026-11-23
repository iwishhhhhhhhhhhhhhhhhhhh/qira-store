/*
 * Alamat tujuan setelah login (?next=...). Hanya alamat di dalam website ini
 * yang diterima, supaya link login tidak bisa dipakai untuk mengarahkan user
 * ke website lain.
 */
export const DEFAULT_AFTER_LOGIN = "/transaksi";

const BASE = "http://qira.invalid";

export function safeNext(next: string | null | undefined) {
  if (!next || !next.startsWith("/")) return DEFAULT_AFTER_LOGIN;

  // Browser membuang tab/baris baru dan menganggap "\" sama dengan "/",
  // jadi "/\t/situs-lain.com" bisa berubah menjadi "//situs-lain.com".
  if (/[\u0000-\u001f\u007f\\]/.test(next) || next.startsWith("//")) {
    return DEFAULT_AFTER_LOGIN;
  }

  // Pastikan hasil akhirnya tetap di website ini.
  try {
    const url = new URL(next, BASE);
    if (url.origin !== BASE) return DEFAULT_AFTER_LOGIN;
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return DEFAULT_AFTER_LOGIN;
  }
}

export function loginHref(next: string) {
  return `/masuk?next=${encodeURIComponent(next)}`;
}
