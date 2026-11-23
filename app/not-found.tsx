import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = {
  title: "Halaman tidak ditemukan | Qira Store",
  robots: { index: false },
};

// data-not-found: dibaca pencatat kunjungan supaya link rusak terlihat di admin > Traffic.
export default function NotFound() {
  return (
    <main data-not-found className="min-h-screen bg-paper text-body">
      <Navbar />
      <section className="mx-auto max-w-[640px] px-4 py-24 text-center sm:px-6 md:py-32">
        <p className="tabular text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">Error 404</p>
        <h1 className="mt-4 text-[32px] font-bold leading-tight tracking-[-0.025em] text-ink md:text-[40px]">
          Halaman ini tidak ditemukan
        </h1>
        <p className="mt-4 text-[17px] leading-relaxed text-muted">
          Mungkin alamatnya salah ketik atau halamannya sudah dipindah. Kamu tetap bisa cek harga HP dari katalog.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/catalog"
            className="inline-flex items-center gap-2 rounded-[10px] bg-brand px-5 py-3 font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98]"
          >
            Buka katalog <ArrowRight size={16} />
          </Link>
          <Link
            href="/"
            className="inline-flex items-center rounded-[10px] border border-line bg-white px-5 py-3 font-semibold text-ink transition hover:border-ink active:scale-[0.98]"
          >
            Ke beranda
          </Link>
        </div>
      </section>
      <Footer />
    </main>
  );
}
