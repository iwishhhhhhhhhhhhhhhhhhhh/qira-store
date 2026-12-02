import Link from "next/link";
import { ArrowRight, Check, Plus, Search } from "lucide-react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PhoneImage from "@/components/PhoneImage";
import PageTransition, { NAV_FORWARD } from "@/components/PageTransition";
import { getGadgetCatalog } from "@/lib/gadget-catalog";
import { getActiveDeductionRules } from "@/lib/deduction-rules";
import { getMaxPriceFromBase } from "@/lib/price-calculator";
import { formatRupiah, gadgetTitle } from "@/lib/format";
import { getPublishedReviews } from "@/lib/reviews";
import Stars from "@/components/Stars";

export const dynamic = "force-dynamic";

const steps = [
  { title: "Cek harga", body: "Pilih model dan memori, lalu isi kondisi layar, bodi, baterai, dan fungsi HP." },
  { title: "Ajukan penjualan", body: "Isi nama, nomor WhatsApp, dan alamat. Kamu langsung dapat nomor referensi." },
  { title: "Pemeriksaan HP", body: "Tim kami menghubungimu dan memeriksa HP untuk memastikan kondisinya sesuai." },
  { title: "Terima pembayaran", body: "Setelah harga akhir disepakati, pembayaran diproses." },
];

const faqs = [
  {
    q: "Apakah estimasi harga sudah final?",
    a: "Belum. Estimasi dihitung dari data yang kamu isi. Harga akhir ditentukan setelah tim kami memeriksa HP. Jika kondisinya sesuai, harganya sama dengan estimasi.",
  },
  {
    q: "Apakah ada biaya untuk cek harga atau mengajukan penjualan?",
    a: "Tidak. Cek harga dan mengirim pengajuan gratis, dan kamu tidak wajib menjual setelah melihat estimasi.",
  },
  {
    q: "Bagaimana kalau kondisi HP ternyata berbeda saat diperiksa?",
    a: "Harga dihitung ulang memakai aturan potongan yang sama untuk kondisi yang ditemukan. Kamu boleh menerima harga baru atau membatalkan penjualan.",
  },
  {
    q: "Data apa saja yang perlu saya siapkan?",
    a: "Model dan kapasitas memori HP, kondisi fisik dan fungsinya, lalu nama, nomor WhatsApp, dan alamat untuk penjemputan.",
  },
  {
    q: "Berapa lama sampai tim Qira menghubungi saya?",
    a: "Tim kami menghubungi lewat WhatsApp setelah pengajuan masuk. Simpan nomor referensi untuk menanyakan status pengajuanmu.",
  },
];

function reviewDate(value: string) {
  return new Intl.DateTimeFormat("id-ID", { month: "long", year: "numeric", timeZone: "Asia/Jakarta" }).format(new Date(value));
}

// Urutan elemen untuk animasi bertahap (.intro / .reveal di globals.css).
function order(i: number) {
  return { "--i": i } as React.CSSProperties;
}

function SectionHead({ eyebrow, title, link }: { eyebrow: string; title: string; link?: { href: string; label: string } }) {
  return (
    <div className="reveal flex flex-wrap items-end justify-between gap-4">
      <div>
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">{eyebrow}</p>
        <h2 className="mt-2.5 text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink md:text-[32px]">
          {title}
        </h2>
      </div>
      {link && (
        <Link href={link.href} className="group -my-2 inline-flex items-center gap-1.5 py-2 text-[15px] font-semibold text-brand">
          {link.label}
          <ArrowRight size={16} className="transition-transform group-hover:translate-x-0.5" />
        </Link>
      )}
    </div>
  );
}

export default async function Home() {
  const [brands, { rules }, reviewData] = await Promise.all([
    getGadgetCatalog(),
    getActiveDeductionRules(),
    getPublishedReviews(6),
  ]);

  const models = brands
    .flatMap((brand) =>
      brand.models.map((model) => ({
        brand,
        model,
        title: gadgetTitle(brand.name, model.name),
        maxPrice: getMaxPriceFromBase(model.basePrice),
      }))
    )
    .sort((a, b) => b.maxPrice - a.maxPrice);

  const popular = models.slice(0, 4);

  // Kartu di hero: model dengan harga tertinggi di database.
  const top = models[0];

  const ruleRows = [...rules].sort((a, b) => a.sort_order - b.sort_order).slice(0, 8);

  return (
    <PageTransition>
      <main className="min-h-screen bg-white text-body">
        <Navbar />

        {/* HERO: masuk bertahap sekali saat website dibuka (.intro) */}
        <section className="bg-paper">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[minmax(0,1fr)_440px] lg:gap-20 xl:px-0">
            <div>
              <p className="intro text-[13px] font-semibold uppercase tracking-[0.08em] text-brand" style={order(0)}>Jual HP bekas</p>
              <h1 className="intro mt-5 text-[40px] font-bold leading-[1.08] tracking-[-0.03em] text-ink sm:text-5xl lg:text-[56px]" style={order(1)}>
                Jual HP bekasmu dengan harga yang jelas sejak awal.
              </h1>
              <p className="intro mt-6 max-w-[620px] text-lg leading-relaxed text-muted" style={order(2)}>
                Pilih model, memori, dan kondisi HP. Kamu langsung lihat estimasi harga beserta
                rincian potongannya, lalu putuskan mau jual atau tidak.
              </p>

              <form
                action="/catalog"
                method="get"
                role="search"
                style={order(3)}
                className="intro mt-8 flex items-center gap-2 rounded-xl border border-line bg-white p-1.5 shadow-[0_4px_12px_rgba(35,35,35,0.04)] focus-within:border-brand focus-within:ring-4 focus-within:ring-brand-tint"
              >
                <Search size={20} className="ml-3 shrink-0 text-faint" aria-hidden />
                <input
                  type="search"
                  name="q"
                  placeholder="Cari model atau merek HP kamu"
                  aria-label="Cari model HP"
                  className="h-12 min-w-0 flex-1 bg-transparent text-base text-ink outline-none placeholder:text-faint"
                />
                <button
                  type="submit"
                  className="inline-flex shrink-0 items-center gap-2 rounded-[10px] bg-brand px-4 py-3.5 font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98] sm:px-6"
                >
                  Cek harga <ArrowRight size={16} className="hidden sm:block" />
                </button>
              </form>

              {popular.length > 0 && (
                <div className="intro mt-5 flex flex-wrap items-center gap-2.5" style={order(4)}>
                  <span className="text-sm text-muted">Populer:</span>
                  {popular.map((item) => (
                    <Link
                      key={item.model.id}
                      href={`/gadget/${item.model.id}`}
                      transitionTypes={NAV_FORWARD}
                      className="rounded-full border border-line bg-white px-3 py-1.5 text-[13px] font-medium text-body transition hover:border-brand hover:text-brand active:scale-[0.97]"
                    >
                      {item.model.name}
                    </Link>
                  ))}
                </div>
              )}

              <ul className="intro mt-7 flex flex-wrap gap-x-7 gap-y-3" style={order(5)}>
                {["Gratis cek harga", "Rincian potongan terbuka", "Dibayar setelah HP dicek"].map((item) => (
                  <li key={item} className="flex items-center gap-2 text-sm font-medium text-body">
                    <Check size={17} strokeWidth={2.5} className="text-brand" />
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            {top && (
              <Link
                href={`/gadget/${top.model.id}`}
                transitionTypes={NAV_FORWARD}
                style={order(3)}
                className="intro group block overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_48px_rgba(35,35,35,0.06)] transition hover:border-brand"
              >
                {/* Panggung HP meniru logo: cincin oranye "Q" di belakang, latar biru es seperti layar HP. */}
                <div className="relative flex h-64 items-center justify-center overflow-hidden bg-sky-tint p-8 sm:h-72">
                  <span
                    aria-hidden
                    className="pointer-events-none absolute -left-14 -top-14 h-40 w-40 rounded-full border-[26px] border-brand-bright transition-transform duration-700 ease-out group-hover:-translate-x-1 group-hover:-translate-y-1 sm:h-44 sm:w-44 sm:border-[28px]"
                  />
                  <span aria-hidden className="pointer-events-none absolute -bottom-20 -right-14 h-40 w-40 rounded-full bg-sky transition-transform duration-700 ease-out group-hover:translate-x-1 group-hover:translate-y-1" />
                  <PhoneImage name={top.title} brand={top.brand.name} image={top.model.image} sizes="(min-width: 1024px) 440px, 90vw" preload morphId={top.model.id} />
                </div>
                <div className="border-t border-line-2 px-6 pb-6 pt-5">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">{top.brand.name}</p>
                  <p className="mt-1 text-lg font-semibold text-ink">{top.title}</p>
                  <p className="mt-4 text-[13px] text-muted">Harga tertinggi di katalog</p>
                  <p className="tabular mt-1 text-[32px] font-bold leading-none tracking-[-0.02em] text-ink">
                    {formatRupiah(top.maxPrice)}
                  </p>
                  <span className="mt-5 flex items-center justify-center gap-2 rounded-[10px] bg-brand px-5 py-3 font-semibold text-white transition group-hover:bg-brand-dark">
                    Cek harga HP ini <ArrowRight size={16} />
                  </span>
                </div>
              </Link>
            )}
          </div>
        </section>

        {/* MEREK */}
        {brands.length > 0 && (
          <section className="mx-auto max-w-[1200px] px-4 pb-8 pt-16 sm:px-6 md:pt-[72px] xl:px-0">
            <SectionHead eyebrow="Mulai dari merek" title="Pilih merek HP kamu" link={{ href: "/catalog", label: "Lihat semua model" }} />
            <div className="reveal mt-7 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6 lg:gap-4">
              {brands.map((brand) => (
                <Link
                  key={brand.id}
                  href={`/catalog?brand=${brand.id}`}
                  className="rounded-xl border border-line bg-white px-5 py-5 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_8px_24px_rgba(35,35,35,0.06)] active:translate-y-0"
                >
                  <p className="text-xl font-bold tracking-[-0.01em] text-ink">{brand.name}</p>
                  <p className="mt-1 text-[13px] text-muted">
                    {brand.models.length} model
                  </p>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* MODEL: kartu bergeser otomatis, berhenti saat disentuh/di-hover */}
        {models.length > 0 && (
          <section className="pb-20 pt-12 md:pb-24">
            <div className="mx-auto max-w-[1200px] px-4 sm:px-6 xl:px-0">
              <SectionHead eyebrow="Katalog" title="Model yang bisa kamu jual" link={{ href: "/catalog", label: "Buka katalog lengkap" }} />
            </div>

            <div
              className="marquee mt-7"
              style={{ "--marquee-duration": `${Math.max(30, models.length * 6)}s` } as React.CSSProperties}
            >
              <ul className="marquee-track">
                {[0, 1].map((copy) =>
                  models.map((item) => (
                    <li key={`${copy}-${item.model.id}`} aria-hidden={copy === 1 || undefined} className="w-[230px] shrink-0 pr-4 sm:w-[290px] sm:pr-5">
                      <Link
                        href={`/gadget/${item.model.id}`}
                        transitionTypes={NAV_FORWARD}
                        tabIndex={copy === 1 ? -1 : undefined}
                        className="group block overflow-hidden rounded-[14px] border border-line bg-white transition duration-300 hover:-translate-y-1.5 hover:border-brand hover:shadow-[0_18px_40px_rgba(35,35,35,0.10)]"
                      >
                        <div className="relative flex h-48 items-center justify-center bg-white p-5 sm:h-[230px]">
                          <div className="relative h-full w-full transition-transform duration-500 ease-out group-hover:scale-[1.06]">
                            <PhoneImage name={item.title} brand={item.brand.name} image={item.model.image} sizes="(min-width: 640px) 270px, 210px" />
                          </div>
                        </div>
                        <div className="border-t border-line-2 px-4 pb-5 pt-4 sm:px-5">
                          <h3 className="truncate font-semibold text-ink">{item.title}</h3>
                          <p className="mt-1.5 flex flex-wrap items-baseline gap-x-1.5">
                            <span className="text-[13px] text-muted">Hingga</span>
                            <span className="tabular text-lg font-bold text-brand">{formatRupiah(item.maxPrice)}</span>
                          </p>
                          <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ink">
                            Cek harga <ArrowRight size={14} className="transition-transform group-hover:translate-x-1" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>

            <p className="mx-auto mt-5 max-w-[1200px] px-4 text-[13px] text-faint sm:px-6 xl:px-0">
              Harga “hingga” adalah harga tertinggi untuk memori terbesar dalam kondisi terbaik.
            </p>
          </section>
        )}

        {/* CARA KERJA */}
        <section id="cara-kerja" className="border-t border-line-2 bg-white">
          <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 md:py-24 xl:px-0">
            <div className="reveal grid grid-cols-1 gap-6 lg:grid-cols-[560px_minmax(0,1fr)] lg:items-end lg:gap-20">
              <div>
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">Cara kerja</p>
                <h2 className="mt-3 text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-ink md:text-[40px]">
                  Empat langkah, tanpa tawar-menawar di awal
                </h2>
              </div>
              <p className="text-[17px] leading-relaxed text-muted">
                Estimasi dihitung otomatis dari data yang kamu isi. Tim kami lalu menghubungi lewat
                WhatsApp untuk pemeriksaan sebelum pembayaran.
              </p>
            </div>

            <ol className="mt-12 grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map((step, index) => (
                <li key={step.title} style={order(index)} className={`reveal border-t-2 pt-6 ${index === 0 ? "border-brand" : "border-line"}`}>
                  <p className={`tabular text-sm font-semibold ${index === 0 ? "text-brand" : "text-faint"}`}>
                    {String(index + 1).padStart(2, "0")}
                  </p>
                  <h3 className="mt-3.5 text-xl font-semibold tracking-[-0.01em] text-ink">{step.title}</h3>
                  <p className="mt-3 text-[15px] leading-relaxed text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* POTONGAN HARGA */}
        {ruleRows.length > 0 && (
          <section id="potongan-harga" className="bg-ink">
            <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-12 px-4 py-20 sm:px-6 md:py-24 lg:grid-cols-[440px_minmax(0,1fr)] lg:gap-24 xl:px-0">
              <div className="reveal">
                <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-sky">Potongan harga</p>
                <h2 className="mt-5 text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-white md:text-[40px]">
                  Kamu tahu persis dari mana angkanya
                </h2>
                <p className="mt-5 text-[17px] leading-relaxed text-on-ink">
                  Setiap kondisi punya potongan tetap, dalam persen atau rupiah. Selama kondisi HP sesuai
                  dengan yang kamu isi, tidak ada potongan lain saat pemeriksaan.
                </p>
                <Link
                  href="/catalog"
                  className="mt-7 inline-flex items-center gap-2 rounded-[10px] bg-white px-[18px] py-[11px] font-semibold text-ink transition hover:bg-paper active:scale-[0.98]"
                >
                  Coba hitung <ArrowRight size={16} />
                </Link>
              </div>

              <div className="reveal" style={order(1)}>
                {/* Di HP kolom "Bagian" pindah ke atas nama kondisi, jadi tabel tidak perlu digeser ke samping. */}
                <table className="w-full text-left">
                  <thead>
                    <tr className="border-b border-white/20 text-xs font-semibold uppercase tracking-[0.06em] text-on-ink-faint">
                      <th className="hidden w-[120px] pb-3 font-semibold sm:table-cell">Bagian</th>
                      <th className="pb-3 font-semibold">Kondisi</th>
                      <th className="pb-3 pl-4 text-right font-semibold">Potongan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {ruleRows.map((rule) => (
                      <tr key={rule.id} className="border-b border-white/10">
                        <td className="hidden py-3.5 text-[13px] font-medium text-on-ink-faint sm:table-cell">{rule.group_name}</td>
                        <td className="py-3.5 text-[15px] text-white">
                          <span className="block text-xs font-medium text-on-ink-faint sm:hidden">{rule.group_name}</span>
                          {rule.label}
                        </td>
                        <td className="tabular whitespace-nowrap py-3.5 pl-4 text-right text-[15px] font-semibold text-[#ff9f78]">
                          {rule.type === "percent" ? `${rule.value}%` : formatRupiah(rule.value)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        )}

        {/* ULASAN PELANGGAN */}
        {reviewData.reviews.length > 0 && (
          <section id="ulasan" className="bg-white">
            <div className="mx-auto max-w-[1200px] px-4 py-20 sm:px-6 md:py-24 xl:px-0">
              <div className="reveal flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
                <div>
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">Ulasan pelanggan</p>
                  <h2 className="mt-3 text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-ink md:text-[40px]">
                    Kata mereka yang sudah menjual
                  </h2>
                </div>
                <div className="flex items-center gap-4">
                  <p className="tabular text-[44px] font-bold leading-none tracking-[-0.02em] text-ink">
                    {reviewData.average.toFixed(1).replace(".", ",")}
                  </p>
                  <div>
                    <Stars value={reviewData.average} size={18} />
                    <p className="mt-1 text-sm text-muted">dari {reviewData.total} ulasan</p>
                  </div>
                </div>
              </div>

              <ul className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
                {reviewData.reviews.map((review, index) => (
                  <li
                    key={review.id}
                    style={order(index)}
                    className="reveal flex flex-col rounded-2xl border border-line bg-paper p-6"
                  >
                    <div className="flex items-center justify-between gap-3">
                      <Stars value={review.rating} size={15} />
                      {review.is_sample && (
                        <span className="rounded-full bg-line-2 px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                          Contoh
                        </span>
                      )}
                    </div>
                    <p className="mt-4 flex-1 text-[15px] leading-relaxed text-body">“{review.comment}”</p>
                    <div className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                      <span className="grid h-9 w-9 shrink-0 place-content-center rounded-full bg-brand-tint text-sm font-bold text-brand-dark">
                        {review.display_name.charAt(0).toUpperCase()}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-ink">{review.display_name}</p>
                        <p className="truncate text-[13px] text-muted">
                          {review.device ? `Jual ${review.device} · ` : ""}
                          {reviewDate(review.created_at)}
                        </p>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* FAQ */}
        <section id="faq" className="bg-paper">
          <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-10 px-4 py-20 sm:px-6 md:py-24 lg:grid-cols-[360px_minmax(0,1fr)] lg:gap-24 xl:px-0">
            <div className="reveal">
              <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">Pertanyaan umum</p>
              <h2 className="mt-3 text-[32px] font-bold leading-[1.15] tracking-[-0.025em] text-ink md:text-[40px]">
                Sebelum kamu menjual
              </h2>
              <p className="mt-4 text-[15px] leading-relaxed text-muted">
                Belum menemukan jawaban? Tanyakan langsung ke tim kami setelah mengirim pengajuan.
              </p>
            </div>

            <div className="reveal border-t border-line" style={order(1)}>
              {faqs.map((item, index) => (
                // .faq: jawaban membuka/menutup dengan halus (globals.css)
                <details key={item.q} open={index === 0} className="faq group border-b border-line">
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-6 py-5 text-[17px] font-semibold text-ink transition-colors hover:text-brand-dark [&::-webkit-details-marker]:hidden">
                    {item.q}
                    <Plus size={18} className="shrink-0 transition duration-300 group-open:rotate-45 group-open:text-brand" />
                  </summary>
                  <p className="-mt-1 pb-5 pr-10 text-[15px] leading-relaxed text-muted">{item.a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="bg-paper px-4 pb-20 sm:px-6 md:pb-24">
          <div className="reveal relative mx-auto flex max-w-[1200px] flex-col items-start justify-between gap-6 overflow-hidden rounded-[20px] bg-brand px-7 py-10 md:flex-row md:items-center md:px-14 md:py-12">
            <span aria-hidden className="pointer-events-none absolute -right-20 -top-28 h-80 w-80 rounded-full border-[44px] border-white/10" />
            <span aria-hidden className="pointer-events-none absolute -bottom-10 right-40 hidden h-24 w-24 rounded-full bg-sky/25 md:block" />
            <div className="relative">
              <h2 className="text-[26px] font-bold tracking-[-0.02em] text-white md:text-[32px]">
                Cek harga HP kamu sekarang
              </h2>
              <p className="mt-2 text-[17px] text-[#ffe1d3]">Gratis dan tanpa kewajiban untuk menjual.</p>
            </div>
            <Link
              href="/catalog"
              className="relative inline-flex shrink-0 items-center gap-2 rounded-[10px] bg-white px-6 py-4 font-semibold text-ink transition hover:bg-paper active:scale-[0.98]"
            >
              Mulai cek harga <ArrowRight size={16} />
            </Link>
          </div>
        </section>

        <Footer />
      </main>
    </PageTransition>
  );
}
