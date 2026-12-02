import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, Check, Smartphone, X } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import SignOutButton from "@/components/SignOutButton";
import { getCurrentUser } from "@/lib/supabase/server";
import { completeAccountHref, getProfile } from "@/lib/account";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { loginHref } from "@/lib/auth-redirect";
import { formatStorage } from "@/lib/price-calculator";
import { formatRupiah, gadgetTitle } from "@/lib/format";
import { getReviewsForReferences } from "@/lib/reviews";
import Stars from "@/components/Stars";
import ReviewForm from "./ReviewForm";

export const metadata: Metadata = {
  title: "Transaksi Saya | Qira Store",
};

type SellRequest = {
  reference: string;
  brand: string;
  model: string;
  storage: string;
  estimated_price: number;
  status: string;
  created_at: string | null;
};

/*
 * Status yang diatur admin (dashboard) -> bahasa untuk user.
 * step: posisi di garis proses Diajukan (1) -> Diproses (2) -> Selesai (3).
 */
const STATUS: Record<string, { label: string; detail: string; step: number; tone: "wait" | "active" | "done" | "stop" }> = {
  pending: {
    label: "Menunggu",
    detail: "Pengajuan sudah kami terima dan sedang menunggu dicek admin. Tim kami akan menghubungimu lewat WhatsApp.",
    step: 1,
    tone: "wait",
  },
  contacted: {
    label: "Diproses",
    detail: "Admin sedang memproses pengajuanmu: menghubungi kamu dan mengatur pemeriksaan HP.",
    step: 2,
    tone: "active",
  },
  completed: {
    label: "Selesai",
    detail: "Penjualan selesai. Terima kasih sudah menjual HP di Qira Store.",
    step: 3,
    tone: "done",
  },
  rejected: {
    label: "Ditolak",
    detail: "Pengajuan ini tidak dilanjutkan. Hubungi tim Qira Store jika ingin tahu alasannya.",
    step: 0,
    tone: "stop",
  },
};

const BADGE = {
  wait: "bg-brand-tint text-brand-dark",
  active: "bg-sky-tint text-sky-ink",
  done: "bg-success-tint text-success",
  stop: "bg-amber-tint text-amber",
};

const STEPS = ["Diajukan", "Diproses", "Selesai"];

function formatDate(value: string | null) {
  if (!value) return "";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Jakarta",
  }).format(new Date(value));
}

function Progress({ step }: { step: number }) {
  return (
    <ol aria-label="Proses penjualan" className="mt-5 grid grid-cols-3 gap-2">
      {STEPS.map((label, index) => {
        const reached = index + 1 <= step;
        const current = index + 1 === step;
        return (
          <li key={label} aria-current={current ? "step" : undefined}>
            <span className="relative block h-1.5 overflow-hidden rounded-full bg-line-2">
              {reached && <span className={`absolute inset-0 rounded-full bg-brand ${current ? "grow-x" : ""}`} />}
            </span>
            <span className={`mt-2 block text-xs ${reached ? "font-semibold text-ink" : "text-faint"}`}>{label}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default async function TransactionsPage() {
  const user = await getCurrentUser();
  if (!user) redirect(loginHref("/transaksi"));
  const profile = await getProfile(user.id);
  if (!profile) redirect(completeAccountHref("/transaksi"));

  // Hanya pengajuan milik user ini (difilter di server dengan id akun).
  const { data, error } = await supabaseAdmin
    .from("sell_requests")
    .select("reference, brand, model, storage, estimated_price, status, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) console.error("Gagal memuat transaksi user:", error.message);
  const requests = (data ?? []) as SellRequest[];

  // Ulasan yang sudah ditulis untuk transaksi selesai.
  const reviews = await getReviewsForReferences(
    requests.filter((item) => item.status === "completed").map((item) => item.reference)
  );

  const meta = user.user_metadata ?? {};
  const accountName = String(profile.full_name ?? meta.full_name ?? meta.name ?? "") || null;
  const accountId = `@${profile.username}`;

  return (
    <PageTransition>
      <main className="min-h-screen bg-paper text-body">
        <Navbar />

        <div className="mx-auto max-w-[880px] px-4 pb-24 pt-8 sm:px-6 md:pt-12">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">Akun saya</p>
              <h1 className="mt-2 text-[28px] font-bold tracking-[-0.025em] text-ink md:text-[32px]">Transaksi saya</h1>
              <p className="mt-1 truncate text-sm text-muted">
                Masuk sebagai <span className="font-medium text-body">{accountName ? `${accountName} · ` : ""}{accountId}</span>
              </p>
            </div>
            <SignOutButton />
          </div>

          {error ? (
            <div role="alert" className="mt-8 rounded-2xl border border-amber-line bg-amber-tint p-6 text-sm text-amber">
              Riwayat transaksi belum bisa dimuat. Silakan muat ulang halaman ini beberapa saat lagi.
            </div>
          ) : requests.length === 0 ? (
            <div className="fade-in mt-8 rounded-2xl border border-dashed border-line bg-white px-6 py-14 text-center">
              <Smartphone className="mx-auto text-faint" size={36} />
              <p className="mt-4 font-semibold text-ink">Belum ada pengajuan</p>
              <p className="mt-1 text-sm text-muted">Cek harga HP kamu, lalu ajukan penjualan. Statusnya akan tampil di sini.</p>
              <Link
                href="/catalog"
                className="mt-6 inline-flex items-center gap-2 rounded-[10px] bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]"
              >
                Mulai cek harga <ArrowRight size={16} />
              </Link>
            </div>
          ) : (
            <ul className="mt-8 space-y-4">
              {requests.map((item, index) => {
                const status = STATUS[item.status] ?? STATUS.pending;
                return (
                  <li
                    key={item.reference}
                    style={{ "--i": Math.min(index, 6) } as React.CSSProperties}
                    className="rise-in rounded-2xl border border-line bg-white p-5 sm:p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-mono text-[13px] font-semibold tracking-wide text-muted">{item.reference}</p>
                        <h2 className="mt-1 text-lg font-semibold tracking-[-0.01em] text-ink">
                          {gadgetTitle(item.brand, item.model)}
                        </h2>
                        <p className="text-[13px] text-muted">
                          Memori {formatStorage(item.storage)}
                          {item.created_at ? ` · Diajukan ${formatDate(item.created_at)}` : ""}
                        </p>
                      </div>
                      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-[13px] font-semibold ${BADGE[status.tone]}`}>
                        {status.tone === "done" && <Check size={14} strokeWidth={3} />}
                        {status.tone === "stop" && <X size={14} strokeWidth={3} />}
                        {status.tone === "wait" && <span className="h-1.5 w-1.5 rounded-full bg-current motion-safe:animate-pulse" />}
                        {status.tone === "active" && <span className="h-1.5 w-1.5 rounded-full bg-current" />}
                        {status.label}
                      </span>
                    </div>

                    {status.tone !== "stop" && <Progress step={status.step} />}

                    <div className="mt-5 flex flex-col gap-3 border-t border-line-2 pt-4 sm:flex-row sm:items-end sm:justify-between">
                      <p className="text-sm leading-relaxed text-muted sm:max-w-[460px]">{status.detail}</p>
                      <div className="shrink-0 sm:text-right">
                        <p className="text-xs text-muted">Estimasi harga</p>
                        <p className="tabular text-xl font-bold text-ink">{formatRupiah(item.estimated_price)}</p>
                      </div>
                    </div>

                    {item.status === "completed" && (
                      <div className="mt-4 border-t border-line-2 pt-4">
                        {reviews.get(item.reference) ? (
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-ink">Ulasanmu</span>
                              <Stars value={reviews.get(item.reference)!.rating} size={14} />
                            </div>
                            <p className="mt-1.5 text-sm leading-relaxed text-muted">“{reviews.get(item.reference)!.comment}”</p>
                          </div>
                        ) : (
                          <ReviewForm reference={item.reference} />
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <Footer />
      </main>
    </PageTransition>
  );
}
