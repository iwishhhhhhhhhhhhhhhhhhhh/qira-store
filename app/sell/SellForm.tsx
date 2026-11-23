"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, LoaderCircle, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import { startTopLoader } from "@/components/TopLoader";
import { Breadcrumbs, Stepper } from "@/components/SellSteps";
import { formatStorage } from "@/lib/price-calculator";
import { formatRupiah } from "@/lib/format";
import { loginHref } from "@/lib/auth-redirect";

const inputClass =
  "w-full rounded-[10px] border border-line bg-white px-3.5 py-3 text-[15px] text-ink outline-none transition placeholder:text-faint focus:border-brand focus:ring-4 focus:ring-brand-tint";

function Field({
  id,
  label,
  optional = false,
  children,
}: {
  id: string;
  label: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={id} className="mb-2 flex items-center gap-1 text-sm font-semibold text-ink">
        {label}
        {optional ? (
          <span className="font-normal text-faint">(opsional)</span>
        ) : (
          <span className="text-amber" aria-hidden>
            *
          </span>
        )}
      </label>
      {children}
    </div>
  );
}

// Data awal diambil dari akun yang sedang login (nama Google / nomor HP OTP).
export default function SellForm({ initialName, initialPhone }: { initialName: string; initialPhone: string }) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const brand = searchParams.get("brand") || "";
  const model = searchParams.get("model") || "";
  const modelId = searchParams.get("modelId") || "";
  const storage = searchParams.get("storage") || "";
  const conditions = (searchParams.get("conditions") || "")
    .split(",")
    .filter(Boolean);
  // Harga di URL hanya pratinjau; harga final dihitung ulang oleh server.
  const previewPrice = Number(searchParams.get("price") || 0);
  const [confirmedPrice, setConfirmedPrice] = useState<number | null>(null);
  const price = confirmedPrice ?? previewPrice;

  const [name, setName] = useState(initialName);
  const [phone, setPhone] = useState(initialPhone);
  const [address, setAddress] = useState("");
  const [notes, setNotes] = useState("");

  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [reference, setReference] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!modelId || !storage) {
      setErrorMessage(
        "Detail gadget tidak lengkap. Silakan kembali dan cek harga gadget lagi."
      );
      return;
    }

    setLoading(true);

    try {
      const response = await fetch("/api/sell", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          name,
          phone,
          address,
          notes,
          modelId,
          storage,
          conditions,
        }),
      });

      const result = await response.json();

      // Sesi login habis di tengah jalan -> masuk lagi, lalu kembali ke form ini.
      if (response.status === 401) {
        router.push(loginHref(window.location.pathname + window.location.search));
        return;
      }

      if (!response.ok) {
        throw new Error(result.error || "Pengajuan gagal dikirim.");
      }

      if (typeof result.price === "number") {
        setConfirmedPrice(result.price);
      }
      setReference(result.reference);
      window.scrollTo({ top: 0 });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Terjadi kesalahan. Silakan coba lagi."
      );
    } finally {
      setLoading(false);
    }
  }

  const summary = (
    <dl className="space-y-3 text-sm">
      {[
        ["Merek", brand || "-"],
        ["Model", model || "-"],
        ["Memori", storage ? formatStorage(storage) : "-"],
        ["Kondisi dipilih", conditions.length ? `${conditions.length} potongan` : "Tanpa potongan"],
      ].map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4">
          <dt className="text-muted">{label}</dt>
          <dd className="text-right font-medium text-body">{value}</dd>
        </div>
      ))}
    </dl>
  );

  if (reference) {
    // Konfirmasi: kartu naik pelan, centang "digambar", lalu isi menyusul.
    const step = (i: number) => ({ "--i": i }) as React.CSSProperties;

    return (
      <main className="min-h-screen bg-paper text-body">
        <Navbar />
        <div className="mx-auto max-w-xl px-4 py-14 sm:px-6">
          <div className="rise-in rounded-2xl border border-line bg-white p-7 text-center sm:p-10">
            <span
              className="pop-in mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-tint text-brand"
              style={{ animationDelay: "120ms" }}
            >
              <svg
                viewBox="0 0 24 24"
                width={28}
                height={28}
                fill="none"
                stroke="currentColor"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
                className="draw-check"
                aria-hidden
              >
                <path d="M20 6 9 17l-5-5" pathLength={1} />
              </svg>
            </span>
            <h1 className="rise-in mt-5 text-2xl font-bold tracking-[-0.02em] text-ink" style={step(2)}>Pengajuan terkirim</h1>
            <p className="rise-in mt-2 text-muted" style={step(3)}>
              Tim kami akan menghubungimu lewat WhatsApp. Status pengajuan bisa kamu pantau di halaman Transaksi saya.
            </p>

            <div className="rise-in mt-6 rounded-xl bg-paper px-5 py-4" style={step(4)}>
              <p className="text-[13px] text-muted">Nomor referensi</p>
              <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-ink">{reference}</p>
            </div>

            <div className="rise-in mt-6 rounded-xl border border-line p-5 text-left" style={step(5)}>
              {summary}
              <div className="mt-4 flex items-end justify-between border-t border-line-2 pt-4">
                <span className="text-sm text-muted">Estimasi harga</span>
                <span className="tabular text-xl font-bold text-ink">{formatRupiah(price)}</span>
              </div>
            </div>

            <p className="mt-5 text-[13px] text-faint">
              Estimasi bukan harga final. Harga akhir ditentukan setelah HP diperiksa.
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <Link
                href="/transaksi"
                className="inline-flex justify-center rounded-[10px] bg-brand px-6 py-3 font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]"
              >
                Lihat status pengajuan
              </Link>
              <Link
                href="/"
                className="inline-flex justify-center rounded-[10px] border border-line bg-white px-6 py-3 font-semibold text-ink transition hover:border-ink active:scale-[0.98]"
              >
                Kembali ke beranda
              </Link>
            </div>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-paper text-body">
      <Navbar />

      <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 sm:px-6 xl:px-0">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <Breadcrumbs
            items={[
              { name: "Beranda", href: "/" },
              { name: "Jual HP", href: "/catalog" },
              ...(modelId ? [{ name: model || modelId, href: `/gadget/${modelId}` }] : []),
              { name: "Data diri" },
            ]}
          />
          <Stepper active={4} />
        </div>

        <h1 className="mt-6 text-[28px] font-bold tracking-[-0.02em] text-ink md:text-[32px]">Ajukan penjualan</h1>
        <p className="mt-2 text-muted">Tim kami akan menghubungi lewat WhatsApp untuk mengatur pemeriksaan HP.</p>

        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-8">
          <form onSubmit={handleSubmit} className="space-y-5 rounded-2xl border border-line bg-white p-5 sm:p-7">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <Field id="name" label="Nama lengkap">
                <input
                  id="name"
                  required
                  maxLength={100}
                  autoComplete="name"
                  value={name}
                  onChange={(event) => setName(event.target.value)}
                  placeholder="Nama sesuai KTP"
                  className={inputClass}
                />
              </Field>
              <Field id="phone" label="Nomor WhatsApp">
                <input
                  id="phone"
                  type="tel"
                  required
                  maxLength={25}
                  autoComplete="tel"
                  inputMode="tel"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="08xx xxxx xxxx"
                  className={inputClass}
                />
              </Field>
            </div>

            <Field id="address" label="Alamat penjemputan">
              <textarea
                id="address"
                required
                maxLength={1000}
                rows={3}
                autoComplete="street-address"
                value={address}
                onChange={(event) => setAddress(event.target.value)}
                placeholder="Jalan, nomor rumah, kelurahan, kecamatan, kota"
                className={inputClass}
              />
            </Field>

            <Field id="notes" label="Catatan" optional>
              <textarea
                id="notes"
                maxLength={2000}
                rows={3}
                value={notes}
                onChange={(event) => setNotes(event.target.value)}
                placeholder="Mis. ada casing, garansi resmi, atau waktu yang nyaman dihubungi"
                className={inputClass}
              />
            </Field>

            <p className="flex items-center gap-3 rounded-[10px] bg-paper px-4 py-3.5 text-sm text-body">
              <ShieldCheck size={18} className="shrink-0 text-brand" />
              Data kamu hanya dipakai untuk memproses pengajuan ini.
            </p>

            {errorMessage && (
              <div key={errorMessage} role="alert" className="rise-in rounded-[10px] border border-amber-line bg-amber-tint px-4 py-3 text-sm text-amber">
                {errorMessage}
              </div>
            )}

            <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={() => {
                  startTopLoader();
                  router.back();
                }}
                className="rounded-[10px] border border-line bg-white px-[18px] py-3 font-semibold text-ink transition hover:border-ink active:scale-[0.98]"
              >
                Kembali
              </button>
              <button
                type="submit"
                disabled={loading}
                className="inline-flex items-center justify-center gap-2 rounded-[10px] bg-brand px-[18px] py-3 font-semibold text-white transition hover:bg-brand-dark enabled:active:scale-[0.98] disabled:cursor-wait disabled:opacity-80"
              >
                {loading ? "Mengirim pengajuan..." : "Kirim pengajuan"}
                {loading ? (
                  <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden />
                ) : (
                  <ArrowRight size={16} />
                )}
              </button>
            </div>
          </form>

          <aside className="rounded-2xl border border-line bg-white p-5 lg:sticky lg:top-[92px]">
            <p className="mb-4 text-[13px] font-semibold text-ink">Ringkasan HP</p>
            {summary}
            <div className="mt-4 border-t border-line-2 pt-4">
              <p className="text-[13px] text-muted">Estimasi harga</p>
              <p className="tabular mt-1 text-[30px] font-bold leading-tight tracking-[-0.02em] text-ink">
                {price > 0 ? formatRupiah(price) : "Belum tersedia"}
              </p>
              <p className="mt-3 text-xs text-faint">Harga dihitung ulang oleh sistem saat pengajuan dikirim.</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
