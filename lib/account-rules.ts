/*
 * Aturan username & password akun user. Dipakai di browser (form) dan di
 * server (API), supaya pesan dan batasannya selalu sama.
 */

export const USERNAME_PATTERN = /^[a-z0-9_.]{3,20}$/;

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function usernameProblem(value: string): string | null {
  const username = normalizeUsername(value);
  if (!username) return "Username wajib diisi.";
  if (username.length < 3) return "Username minimal 3 karakter.";
  if (username.length > 20) return "Username maksimal 20 karakter.";
  if (!USERNAME_PATTERN.test(username)) return "Username hanya boleh huruf kecil, angka, titik, dan garis bawah.";
  if (/^[._]|[._]$/.test(username)) return "Username tidak boleh diawali atau diakhiri titik / garis bawah.";
  return null;
}

export function passwordProblem(value: string): string | null {
  if (value.length < 8) return "Password minimal 8 karakter.";
  if (value.length > 72) return "Password maksimal 72 karakter.";
  if (!/[a-zA-Z]/.test(value) || !/\d/.test(value)) return "Password harus berisi huruf dan angka.";
  return null;
}
