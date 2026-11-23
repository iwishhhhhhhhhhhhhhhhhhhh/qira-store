"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ChartLine,
  Eye,
  EyeOff,
  Inbox,
  LoaderCircle,
  Lock,
  Percent,
  ShieldCheck,
  User,
} from "lucide-react";
import { inputClass } from "./panels/shared";
import { Alert, buttonClass, cx } from "./panels/ui";

const FEATURES = [
  { Icon: Inbox, title: "Pengajuan jual", text: "Pantau dan tindak lanjuti pelanggan yang ingin menjual HP." },
  { Icon: Percent, title: "Harga & potongan", text: "Atur harga dasar tiap model dan potongan sesuai kondisi." },
  { Icon: ChartLine, title: "Traffic & SEO", text: "Lihat pengunjung, sumber kunjungan, dan halaman terpopuler." },
];

export default function AdminLoginForm() {
  const router = useRouter();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();

    if (loading) return;

    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/admin/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        setError(result.error || "Username atau password salah.");
        return;
      }

      // Muat ulang halaman agar server membaca cookie sesi admin.
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Coba lagi.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="admin-shell grid min-h-screen bg-adm-surface lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* Panel merek */}
      <section className="relative hidden overflow-hidden bg-[#1a1918] text-[#a39e96] lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
        {/* Ornamen dari logo: cincin Q oranye dan layar biru es */}
        <div aria-hidden className="pointer-events-none absolute -bottom-56 -right-52 size-[460px] rounded-full border-[64px] border-[#f16b34]/90" />
        <div aria-hidden className="pointer-events-none absolute -bottom-8 right-56 size-20 rounded-full bg-[#bbf2ff]/80" />
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 opacity-[0.05] [background-image:linear-gradient(#fff_1px,transparent_1px),linear-gradient(90deg,#fff_1px,transparent_1px)] [background-size:40px_40px]"
        />

        <div className="relative flex items-center gap-3">
          <Image src="/brand/qira-mark.png" alt="" width={276} height={240} priority className="h-8 w-auto" />
          <Image src="/brand/qira-wordmark-white.png" alt="Qira Store" width={1411} height={200} priority className="h-4 w-auto" />
          <span className="ml-1 rounded border border-white/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider">
            Admin
          </span>
        </div>

        <div className="relative max-w-md">
          <h2 className="text-[34px] font-semibold leading-[1.15] tracking-tight text-white">
            Semua urusan toko, dalam satu panel.
          </h2>
          <p className="mt-4 text-[15px] leading-7">
            Katalog, harga, pengajuan pelanggan, dan performa website Qira Store dikelola dari sini.
          </p>

          <ul className="mt-10 space-y-5">
            {FEATURES.map((feature) => (
              <li key={feature.title} className="flex gap-4">
                <span className="grid size-9 shrink-0 place-content-center rounded-lg border border-white/10 bg-white/5 text-[#f0773f]">
                  <feature.Icon className="size-4" />
                </span>
                <span>
                  <span className="block text-sm font-medium text-white">{feature.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-5">{feature.text}</span>
                </span>
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-[#8f8a84]">© {new Date().getFullYear()} Qira Store · Akses khusus tim internal</p>
      </section>

      {/* Form masuk */}
      <section className="flex min-h-screen flex-col px-5 py-8 sm:px-10">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5 lg:invisible">
            <Image src="/brand/qira-mark.png" alt="" width={276} height={240} className="h-7 w-auto" />
            <Image src="/brand/qira-wordmark.png" alt="Qira Store" width={1411} height={200} className="h-3.5 w-auto" />
          </div>
          <Link href="/" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-adm-fg-2 transition-colors hover:text-adm-fg">
            <ArrowLeft className="size-3.5" /> Ke website
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[380px]">
            <span className="grid size-11 place-content-center rounded-xl border border-adm-line bg-adm-subtle text-adm-fg">
              <Lock className="size-5" />
            </span>
            <h1 className="mt-6 text-2xl font-semibold tracking-tight text-adm-fg">Masuk ke panel admin</h1>
            <p className="mt-1.5 text-sm text-adm-fg-2">Gunakan akun administrator Qira Store untuk melanjutkan.</p>

            <form onSubmit={handleLogin} className="mt-8 space-y-5">
              <div>
                <label htmlFor="username" className="mb-1.5 block text-[13px] font-medium text-adm-fg">
                  Username
                </label>
                <div className="relative">
                  <User className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-adm-fg-3" />
                  <input
                    id="username"
                    name="username"
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    placeholder="Masukkan username"
                    required
                    autoFocus
                    disabled={loading}
                    className={cx(inputClass, "h-10 pl-9")}
                  />
                </div>
              </div>

              <div>
                <label htmlFor="password" className="mb-1.5 block text-[13px] font-medium text-adm-fg">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-adm-fg-3" />
                  <input
                    id="password"
                    name="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    placeholder="Masukkan password"
                    required
                    disabled={loading}
                    className={cx(inputClass, "h-10 px-9")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Sembunyikan password" : "Tampilkan password"}
                    aria-pressed={showPassword}
                    className="absolute right-1.5 top-1/2 grid size-7 -translate-y-1/2 place-content-center rounded-md text-adm-fg-3 transition-colors hover:bg-adm-hover hover:text-adm-fg"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {error && <Alert tone="danger">{error}</Alert>}

              <button
                type="submit"
                disabled={loading || !username.trim() || !password}
                className={cx(buttonClass("primary"), "h-10 w-full")}
              >
                {loading && <LoaderCircle className="size-4 animate-spin" />}
                {loading ? "Memeriksa..." : "Masuk"}
              </button>
            </form>

            <div className="mt-8 flex items-start gap-3 rounded-lg border border-adm-line bg-adm-subtle px-4 py-3">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-adm-ok" />
              <p className="text-xs leading-5 text-adm-fg-2">
                Halaman ini khusus administrator. Sesi login berakhir otomatis setelah 8 jam.
              </p>
            </div>
          </div>
        </div>

        <p className="text-center text-xs text-adm-fg-3 lg:hidden">© {new Date().getFullYear()} Qira Store</p>
      </section>
    </main>
  );
}
