import { redirect } from "next/navigation";
import { Check, ShieldCheck } from "lucide-react";
import Navbar from "@/components/Navbar";
import PageTransition from "@/components/PageTransition";
import { getCurrentUser } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth-redirect";
import { completeAccountHref, getProfile } from "@/lib/account";
import { formatStorage } from "@/lib/price-calculator";
import { formatRupiah } from "@/lib/format";
import LoginForm, { type AuthMode } from "./LoginForm";

export type AuthSearchParams = Promise<{ next?: string | string[]; error?: string | string[] }>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

// Jika user datang dari alur jual, tampilkan HP yang sedang ia jual.
function sellSummary(next: string) {
  if (!next.startsWith("/sell?")) return null;
  const params = new URLSearchParams(next.slice("/sell?".length));
  const model = params.get("model");
  if (!model) return null;
  const brand = params.get("brand") ?? "";
  const title = model.toLowerCase().startsWith(brand.toLowerCase()) ? model : `${brand} ${model}`.trim();
  const price = Number(params.get("price") || 0);
  const storage = params.get("storage");
  return { title, storage: storage ? formatStorage(storage) : null, price: price > 0 ? price : null };
}

const BENEFITS: Record<AuthMode, string[]> = {
  masuk: [
  "Lihat status pengajuanmu kapan saja: menunggu, diproses, atau selesai.",
  "Riwayat semua HP yang pernah kamu ajukan tersimpan di satu tempat.",
  "Masuk dengan Google atau dengan username dan password sendiri.",
  ],
  daftar: [
    "Daftar cukup dengan akun Google, tanpa verifikasi email lagi.",
    "Buat username dan password supaya bisa masuk tanpa Google.",
    "Pantau status penjualan HP-mu dari diajukan sampai dibayar.",
  ],
};

/** Tampilan halaman /masuk dan /daftar (formnya beda, tata letak sama). */
export default async function AuthPage({ searchParams, mode }: { searchParams: AuthSearchParams; mode: AuthMode }) {
  const params = await searchParams;
  const next = safeNext(first(params.next));

  // Sudah login -> ke tujuan, atau lengkapi akun dulu jika belum punya username.
  const user = await getCurrentUser();
  if (user) redirect((await getProfile(user.id)) ? next : completeAccountHref(next));

  const summary = sellSummary(next);
  const googleError = first(params.error) === "google";

  return (
    <PageTransition>
      <main className="min-h-screen bg-paper text-body">
        <Navbar />

        <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-6 px-4 pb-20 pt-8 sm:px-6 md:pt-12 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-10 xl:px-0">
          {/* Form masuk / daftar */}
          <section className="rise-in rounded-2xl border border-line bg-white p-6 sm:p-10">
            <div className="mx-auto max-w-[420px]">
              {/* Di HP: ringkasan HP tampil di atas form */}
              {summary && (
                <div className="mb-6 flex items-center justify-between gap-4 rounded-xl bg-paper px-4 py-3 lg:hidden">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold leading-snug text-ink">{summary.title}</p>
                    {summary.storage && <p className="text-[13px] text-muted">Memori {summary.storage}</p>}
                  </div>
                  {summary.price && (
                    <p className="tabular shrink-0 text-right text-[15px] font-bold text-ink">{formatRupiah(summary.price)}</p>
                  )}
                </div>
              )}

              <LoginForm next={next} mode={mode} googleError={googleError} sellFlow={Boolean(summary)} />
            </div>
          </section>

          {/* Panel samping (layar lebar) */}
          <aside className="rise-in hidden flex-col justify-between rounded-2xl bg-ink p-8 text-on-ink lg:flex" style={{ "--i": 1 } as React.CSSProperties}>
            <div>
              {summary ? (
                <>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-sky">HP yang kamu jual</p>
                  <p className="mt-4 text-2xl font-bold tracking-[-0.02em] text-white">{summary.title}</p>
                  {summary.storage && <p className="mt-1 text-[15px]">Memori {summary.storage}</p>}
                  {summary.price && (
                    <>
                      <p className="mt-6 text-[13px]">Estimasi harga</p>
                      <p className="tabular mt-1 text-[34px] font-bold leading-none tracking-[-0.02em] text-white">
                        {formatRupiah(summary.price)}
                      </p>
                    </>
                  )}
                </>
              ) : (
                <>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-sky">{mode === "daftar" ? "Keuntungan punya akun" : "Kenapa perlu akun"}</p>
                  <p className="mt-4 text-2xl font-bold leading-snug tracking-[-0.02em] text-white">
                    Pantau penjualan HP-mu dari awal sampai dibayar.
                  </p>
                </>
              )}

              <ul className="mt-8 space-y-4 border-t border-white/10 pt-6">
                {BENEFITS[mode].map((item) => (
                  <li key={item} className="flex gap-3 text-[15px] leading-relaxed">
                    <Check size={18} strokeWidth={2.5} className="mt-0.5 shrink-0 text-sky" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <p className="mt-10 flex items-center gap-2.5 text-[13px]">
              <ShieldCheck size={16} className="shrink-0 text-sky" />
              Data kamu hanya dipakai untuk memproses pengajuan penjualan.
            </p>
          </aside>
        </div>
      </main>
    </PageTransition>
  );
}
