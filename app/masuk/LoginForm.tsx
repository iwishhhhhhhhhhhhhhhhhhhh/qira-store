"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle } from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { startTopLoader } from "@/components/TopLoader";

const GoogleIcon = () => (
  <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 48 48" aria-hidden>
    <path fill="#FFC107" d="M43.611 20.083H42V20H24v8h11.303c-1.649 4.657-6.08 8-11.303 8-6.627 0-12-5.373-12-12s5.373-12 12-12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 12.955 4 4 12.955 4 24s8.955 20 20 20 20-8.955 20-20c0-1.341-.138-2.65-.389-3.917z" />
    <path fill="#FF3D00" d="M6.306 14.691l6.571 4.819C14.655 15.108 18.961 12 24 12c3.059 0 5.842 1.154 7.961 3.039l5.657-5.657C34.046 6.053 29.268 4 24 4 16.318 4 9.656 8.337 6.306 14.691z" />
    <path fill="#4CAF50" d="M24 44c5.166 0 9.86-1.977 13.409-5.192l-6.19-5.238C29.211 35.091 26.715 36 24 36c-5.202 0-9.619-3.317-11.283-7.946l-6.522 5.025C9.505 39.556 16.227 44 24 44z" />
    <path fill="#1976D2" d="M43.611 20.083H42V20H24v8h11.303c-.792 2.237-2.231 4.166-4.087 5.571l6.19 5.238C36.971 39.205 44 34 44 24c0-1.341-.138-2.65-.389-3.917z" />
  </svg>
);

export const fieldBox =
  "flex items-center rounded-[10px] border border-line bg-white transition focus-within:border-brand focus-within:ring-4 focus-within:ring-brand-tint";
export const fieldInput =
  "h-12 min-w-0 flex-1 bg-transparent px-3.5 text-[15px] text-ink outline-none placeholder:text-faint";

export type AuthMode = "masuk" | "daftar";

const COPY: Record<AuthMode, { title: string; lead: string; google: string }> = {
  masuk: {
    title: "Masuk ke akunmu",
    lead: "Masuk dengan Google atau dengan username dan password yang kamu buat saat daftar.",
    google: "Masuk dengan Google",
  },
  daftar: {
    title: "Buat akun Qira",
    lead: "Daftar memakai akun Google, lalu buat username dan password untuk masuk berikutnya.",
    google: "Daftar dengan Google",
  },
};

export default function LoginForm({
  next,
  mode,
  googleError,
  sellFlow,
}: {
  next: string;
  mode: AuthMode;
  googleError: boolean;
  sellFlow: boolean;
}) {
  const router = useRouter();
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"google" | "password" | null>(null);
  const [error, setError] = useState(googleError ? "Masuk dengan Google gagal. Silakan coba lagi." : "");

  async function continueWithGoogle() {
    setError("");
    setBusy("google");
    const callback = new URL("/auth/callback", window.location.origin);
    callback.searchParams.set("next", next);
    callback.searchParams.set("mode", mode);

    const { error: oauthError } = await createSupabaseBrowser().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: callback.toString() },
    });
    // Berhasil = browser pindah ke halaman Google, jadi kode di bawah hanya untuk error.
    if (oauthError) {
      setBusy(null);
      setError("Tidak bisa membuka halaman Google. Periksa koneksi lalu coba lagi.");
    }
  }

  async function signInWithPassword(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!identifier.trim() || !password) {
      setError("Isi username/email dan password.");
      return;
    }

    setBusy("password");
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier, password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setBusy(null);
        setError(result.error || "Gagal masuk. Coba lagi.");
        return;
      }
      startTopLoader(next);
      router.replace(next);
      router.refresh();
    } catch {
      setBusy(null);
      setError("Koneksi terputus. Periksa internet kamu lalu coba lagi.");
    }
  }

  const copy = COPY[mode];

  return (
    <div>
      <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">{copy.title}</h1>
          <p className="mt-2 text-muted">
            {sellFlow
              ? `${mode === "daftar" ? "Buat akun" : "Masuk"} dulu supaya pengajuanmu tersimpan dan statusnya bisa kamu pantau. `
              : ""}
            {copy.lead}
          </p>

          <button
            type="button"
            onClick={continueWithGoogle}
            disabled={busy !== null}
            className="mt-7 flex w-full items-center justify-center gap-3 rounded-[10px] border border-line bg-white px-5 py-3.5 font-semibold text-ink transition hover:border-ink enabled:active:scale-[0.98] disabled:cursor-wait disabled:opacity-70"
          >
            {busy === "google" ? <LoaderCircle size={20} className="motion-safe:animate-spin" aria-hidden /> : <GoogleIcon />}
            {copy.google}
          </button>

          {mode === "daftar" ? (
            <>
              <ol className="mt-7 space-y-4 border-t border-line pt-6">
                {[
                  ["Pilih akun Google", "Email akunmu diambil dari Google, jadi tidak perlu verifikasi lagi."],
                  ["Buat username & password", "Isi nama, username, dan password di langkah berikutnya."],
                  ["Selesai", "Berikutnya kamu bisa masuk dengan Google atau username + password."],
                ].map(([title, text], index) => (
                  <li key={title} className="flex gap-3.5">
                    <span className="tabular grid h-7 w-7 shrink-0 place-content-center rounded-full bg-brand-tint text-[13px] font-bold text-brand-dark">
                      {index + 1}
                    </span>
                    <span>
                      <span className="block text-[15px] font-semibold text-ink">{title}</span>
                      <span className="block text-sm text-muted">{text}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-7 text-center text-sm text-muted">
                Sudah punya akun?{" "}
                <Link href={`/masuk?next=${encodeURIComponent(next)}`} className="font-semibold text-brand hover:text-brand-dark">
                  Masuk di sini
                </Link>
              </p>
            </>
          ) : (
            <>
              <div className="my-6 flex items-center gap-4 text-[13px] text-faint">
                <span className="h-px flex-1 bg-line" />
                atau dengan username
                <span className="h-px flex-1 bg-line" />
              </div>

              <form onSubmit={signInWithPassword} noValidate className="space-y-4">
                <div>
                  <label htmlFor="identifier" className="mb-2 block text-sm font-semibold text-ink">
                    Username atau email
                  </label>
                  <div className={fieldBox}>
                    <input
                      id="identifier"
                      type="text"
                      autoComplete="username"
                      autoCapitalize="none"
                      spellCheck={false}
                      value={identifier}
                      onChange={(event) => setIdentifier(event.target.value)}
                      placeholder="username atau nama@gmail.com"
                      maxLength={120}
                      className={fieldInput}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="password" className="mb-2 block text-sm font-semibold text-ink">
                    Password
                  </label>
                  <div className={fieldBox}>
                    <input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      placeholder="Password kamu"
                      maxLength={72}
                      className={fieldInput}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((value) => !value)}
                      aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                      className="mr-2 grid h-9 w-9 place-content-center rounded-lg text-faint transition-colors hover:text-ink"
                    >
                      {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={busy !== null}
                  className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 py-3.5 font-semibold text-white transition hover:bg-brand-dark enabled:active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
                >
                  {busy === "password" ? "Memeriksa..." : "Masuk"}
                  {busy === "password" && <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden />}
                </button>
              </form>

              <p className="mt-4 text-center text-sm">
                <Link
                  href={`/lupa-password?next=${encodeURIComponent(next)}`}
                  className="font-semibold text-brand hover:text-brand-dark"
                >
                  Lupa password?
                </Link>
              </p>
              <p className="mt-6 text-center text-sm text-muted">
                Belum punya akun?{" "}
                <Link href={`/daftar?next=${encodeURIComponent(next)}`} className="font-semibold text-brand hover:text-brand-dark">
                  Daftar sekarang
                </Link>
              </p>
            </>
          )}
      </div>

      {error && (
        <div key={error} role="alert" className="rise-in mt-5 rounded-[10px] border border-amber-line bg-amber-tint px-4 py-3 text-sm text-amber">
          {error}
        </div>
      )}

      <p className="mt-7 text-center text-[13px] leading-relaxed text-faint">
        Dengan melanjutkan, kamu setuju data kamu dipakai untuk memproses pengajuan penjualan HP.
      </p>
    </div>
  );
}
