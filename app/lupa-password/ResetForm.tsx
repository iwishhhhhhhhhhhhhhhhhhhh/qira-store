"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, Eye, EyeOff, LoaderCircle, MailCheck } from "lucide-react";
import { startTopLoader } from "@/components/TopLoader";
import { passwordProblem } from "@/lib/account-rules";
import { fieldBox, fieldInput } from "@/app/masuk/LoginForm";

const RESEND_SECONDS = 60;

const primaryButton =
  "flex w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-5 py-3.5 font-semibold text-white transition hover:bg-brand-dark enabled:active:scale-[0.98] disabled:cursor-wait disabled:opacity-80";

async function post(url: string, body: unknown) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const result = await response.json().catch(() => ({}));
  return { ok: response.ok, result };
}

export default function ResetForm({ next }: { next: string }) {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "verify">("request");
  const [identifier, setIdentifier] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState<"send" | "reset" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = window.setTimeout(() => setCooldown((value) => value - 1), 1000);
    return () => window.clearTimeout(timer);
  }, [cooldown]);

  async function sendCode(event?: React.FormEvent) {
    event?.preventDefault();
    setError("");
    setNotice("");
    if (!identifier.trim()) {
      setError("Isi username atau email akunmu.");
      return;
    }

    setBusy("send");
    try {
      const { ok, result } = await post("/api/auth/forgot", { identifier });
      setBusy(null);
      if (!ok) {
        setError(result.error || "Kode belum bisa dikirim. Coba lagi.");
        return;
      }
      setCooldown(RESEND_SECONDS);
      if (step === "verify") setNotice("Kode baru sudah dikirim. Pakai kode yang paling baru.");
      setStep("verify");
    } catch {
      setBusy(null);
      setError("Koneksi terputus. Periksa internet kamu lalu coba lagi.");
    }
  }

  async function resetPassword(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    setNotice("");

    const problem =
      (code.length < 6 ? "Masukkan kode verifikasi dari email." : null) ??
      passwordProblem(password) ??
      (password !== confirm ? "Konfirmasi password tidak sama." : null);
    if (problem) {
      setError(problem);
      return;
    }

    setBusy("reset");
    try {
      const { ok, result } = await post("/api/auth/reset", { identifier, code, password });
      if (!ok) {
        setBusy(null);
        setError(result.error || "Password belum bisa diganti. Coba lagi.");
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

  return (
    <div>
      <AnimatePresence mode="wait" initial={false}>
        {step === "request" ? (
          <motion.div
            key="request"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
          >
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">Lupa password</h1>
            <p className="mt-2 text-muted">
              Masukkan username atau email akunmu. Kami kirim kode verifikasi ke email untuk membuat password baru.
            </p>

            <form onSubmit={sendCode} noValidate className="mt-7 space-y-5">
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
                    autoFocus
                    value={identifier}
                    onChange={(event) => setIdentifier(event.target.value)}
                    placeholder="username atau nama@gmail.com"
                    maxLength={120}
                    className={fieldInput}
                  />
                </div>
              </div>

              <button type="submit" disabled={busy !== null} className={primaryButton}>
                {busy === "send" ? "Mengirim..." : "Kirim kode"}
                {busy === "send" && <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden />}
              </button>
            </form>
          </motion.div>
        ) : (
          <motion.div
            key="verify"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6, transition: { duration: 0.12 } }}
          >
            <span className="grid h-12 w-12 place-content-center rounded-full bg-brand-tint text-brand-dark">
              <MailCheck size={22} />
            </span>
            <h1 className="mt-5 text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink sm:text-[32px]">Cek email kamu</h1>
            <p className="mt-2 text-muted">
              Jika <span className="font-semibold text-ink">{identifier.trim()}</span> terdaftar, kode verifikasi sudah
              dikirim ke email akunnya. Cek juga folder Spam.
            </p>

            <form onSubmit={resetPassword} noValidate className="mt-7 space-y-5">
              <div>
                <label htmlFor="code" className="mb-2 block text-sm font-semibold text-ink">
                  Kode verifikasi
                </label>
                <div className={fieldBox}>
                  <input
                    id="code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    autoFocus
                    value={code}
                    onChange={(event) => setCode(event.target.value.replace(/\D/g, "").slice(0, 10))}
                    placeholder="123456"
                    className={`${fieldInput} tabular text-lg font-semibold tracking-[0.3em] placeholder:font-normal placeholder:tracking-[0.3em]`}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="new-password" className="mb-2 block text-sm font-semibold text-ink">
                  Password baru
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
                <p className={`mt-1.5 text-[13px] ${password && passwordProblem(password) ? "text-amber" : "text-faint"}`}>
                  {(password && passwordProblem(password)) || "Minimal 8 karakter, berisi huruf dan angka."}
                </p>
              </div>

              <div>
                <label htmlFor="confirm-password" className="mb-2 block text-sm font-semibold text-ink">
                  Ulangi password baru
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

              <button type="submit" disabled={busy !== null} className={primaryButton}>
                {busy === "reset" ? "Menyimpan..." : "Simpan password baru"}
                {busy === "reset" && <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden />}
              </button>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-sm">
              <button
                type="button"
                onClick={() => {
                  setStep("request");
                  setCode("");
                  setError("");
                  setNotice("");
                }}
                className="font-semibold text-muted hover:text-ink"
              >
                Ganti username/email
              </button>
              <button
                type="button"
                onClick={() => sendCode()}
                disabled={busy !== null || cooldown > 0}
                className="tabular font-semibold text-brand hover:text-brand-dark disabled:cursor-default disabled:text-faint"
              >
                {cooldown > 0 ? `Kirim ulang dalam ${cooldown} dtk` : busy === "send" ? "Mengirim..." : "Kirim ulang kode"}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {notice && (
        <div key={notice} role="status" className="rise-in mt-5 rounded-[10px] border border-sky bg-sky-tint px-4 py-3 text-sm text-sky-ink">
          {notice}
        </div>
      )}
      {error && (
        <div key={error} role="alert" className="rise-in mt-5 rounded-[10px] border border-amber-line bg-amber-tint px-4 py-3 text-sm text-amber">
          {error}
        </div>
      )}

      <Link
        href={`/masuk?next=${encodeURIComponent(next)}`}
        className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={16} /> Kembali ke halaman masuk
      </Link>
    </div>
  );
}
