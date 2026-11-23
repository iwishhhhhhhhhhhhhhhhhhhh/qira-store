"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, LoaderCircle, Lock } from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase/client";
import { startTopLoader } from "@/components/TopLoader";
import { normalizeUsername, passwordProblem, usernameProblem } from "@/lib/account-rules";
import { fieldBox, fieldInput } from "@/app/masuk/LoginForm";

export default function CompleteForm({
  next,
  email,
  initialName,
  initialUsername,
  avatar,
}: {
  next: string;
  email: string;
  initialName: string;
  initialUsername: string;
  avatar: string | null;
}) {
  const router = useRouter();
  const [fullName, setFullName] = useState(initialName);
  const [username, setUsername] = useState(initialUsername);
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const usernameHint = username ? usernameProblem(username) : null;
  const passwordHint = password ? passwordProblem(password) : null;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    const problem =
      (!fullName.trim() ? "Nama lengkap wajib diisi." : null) ??
      usernameProblem(username) ??
      passwordProblem(password) ??
      (password !== confirm ? "Konfirmasi password tidak sama." : null);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy(true);
    try {
      const response = await fetch("/api/auth/complete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fullName, username: normalizeUsername(username), password }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setBusy(false);
        setError(result.error || "Gagal menyimpan akun. Coba lagi.");
        return;
      }
      startTopLoader(next);
      router.replace(next);
      router.refresh();
    } catch {
      setBusy(false);
      setError("Koneksi terputus. Periksa internet kamu lalu coba lagi.");
    }
  }

  async function useOtherAccount() {
    await createSupabaseBrowser().auth.signOut();
    router.replace(`/daftar?next=${encodeURIComponent(next)}`);
    router.refresh();
  }

  return (
    <form onSubmit={submit} noValidate className="mt-7 space-y-5">
      {/* Email dari Google, tidak bisa diubah */}
      <div>
        <p className="mb-2 text-sm font-semibold text-ink">Email</p>
        <div className="flex items-center gap-3 rounded-[10px] border border-line bg-paper px-3.5 py-2.5">
          {avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatar} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full" />
          ) : (
            <span className="grid h-8 w-8 place-content-center rounded-full bg-brand-tint text-sm font-bold text-brand-dark">
              {email.charAt(0).toUpperCase()}
            </span>
          )}
          <span className="min-w-0 flex-1 truncate text-[15px] text-ink">{email}</span>
          <Lock size={15} className="shrink-0 text-faint" aria-label="Tidak bisa diubah" />
        </div>
        <p className="mt-1.5 text-[13px] text-faint">
          Sama dengan akun Google kamu.{" "}
          <button type="button" onClick={useOtherAccount} className="font-semibold text-brand hover:text-brand-dark">
            Pakai akun lain
          </button>
        </p>
      </div>

      <div>
        <label htmlFor="fullName" className="mb-2 block text-sm font-semibold text-ink">
          Nama lengkap
        </label>
        <div className={fieldBox}>
          <input
            id="fullName"
            autoComplete="name"
            value={fullName}
            onChange={(event) => setFullName(event.target.value)}
            maxLength={100}
            placeholder="Nama sesuai KTP"
            className={fieldInput}
          />
        </div>
      </div>

      <div>
        <label htmlFor="username" className="mb-2 block text-sm font-semibold text-ink">
          Username
        </label>
        <div className={fieldBox}>
          <span className="pl-3.5 text-[15px] text-faint">@</span>
          <input
            id="username"
            autoComplete="username"
            autoCapitalize="none"
            spellCheck={false}
            value={username}
            onChange={(event) => setUsername(event.target.value.toLowerCase().replace(/\s/g, ""))}
            maxLength={20}
            placeholder="namakamu"
            className={`${fieldInput} pl-1`}
          />
        </div>
        <p className={`mt-1.5 text-[13px] ${usernameHint ? "text-amber" : "text-faint"}`}>
          {usernameHint ?? "3–20 karakter: huruf kecil, angka, titik, atau garis bawah."}
        </p>
      </div>

      <div>
        <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-ink">
          Password
        </label>
        <div className={fieldBox}>
          <input
            id="new-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            maxLength={72}
            placeholder="Minimal 8 karakter"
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
        <p className={`mt-1.5 text-[13px] ${passwordHint ? "text-amber" : "text-faint"}`}>
          {passwordHint ?? "Minimal 8 karakter, berisi huruf dan angka."}
        </p>
      </div>

      <div>
        <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-ink">
          Ulangi password
        </label>
        <div className={fieldBox}>
          <input
            id="confirm-password"
            type={showPassword ? "text" : "password"}
            autoComplete="new-password"
            value={confirm}
            onChange={(event) => setConfirm(event.target.value)}
            maxLength={72}
            placeholder="Ketik ulang password"
            className={fieldInput}
          />
        </div>
        {confirm && confirm !== password && <p className="mt-1.5 text-[13px] text-amber">Password belum sama.</p>}
      </div>

      {error && (
        <div key={error} role="alert" className="rise-in rounded-[10px] border border-amber-line bg-amber-tint px-4 py-3 text-sm text-amber">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={busy}
        className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 py-3.5 font-semibold text-white transition hover:bg-brand-dark enabled:active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
      >
        {busy ? "Menyimpan..." : "Buat akun"}
        {busy && <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden />}
      </button>
    </form>
  );
}
