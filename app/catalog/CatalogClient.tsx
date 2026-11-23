"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Search, SearchX } from "lucide-react";
import type { GadgetBrand } from "@/data/gadgets";
import { getMaxPriceFromBase } from "@/lib/price-calculator";
import { formatRupiah, gadgetTitle } from "@/lib/format";
import PhoneImage from "@/components/PhoneImage";
import { NAV_FORWARD } from "@/components/PageTransition";
import { EASE_OUT } from "@/components/MotionProvider";
import { Breadcrumbs } from "@/components/SellSteps";

/* ------------------------------ Data & helper ------------------------------ */

const SORTS = [
  { id: "price-desc", label: "Harga tertinggi" },
  { id: "price-asc", label: "Harga terendah" },
  { id: "name", label: "Nama (A–Z)" },
] as const;

type SortId = (typeof SORTS)[number]["id"];

/* ------------------------------- Komponen kecil ---------------------------- */

function FilterGroup({ title, children }: { title: string; children: React.ReactNode }) {
  const [open, setOpen] = useState(true);

  return (
    <div className="border-b border-line pb-5">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        className="flex w-full items-center justify-between pb-2 text-left text-sm font-semibold text-ink"
      >
        {title}
        <ChevronDown size={16} className={`text-muted transition-transform ${open ? "" : "-rotate-90"}`} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden"
          >
            <div className="space-y-0.5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function FilterOption({
  name,
  label,
  checked,
  count,
  onChange,
}: {
  name: string;
  label: string;
  checked: boolean;
  count?: number;
  onChange: () => void;
}) {
  return (
    <label
      className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors hover:bg-paper ${checked ? "bg-brand-tint font-semibold text-brand-dark hover:bg-brand-tint" : "text-body"}`}
    >
      <input
        type="radio"
        name={name}
        checked={checked}
        onChange={onChange}
        className="h-4 w-4 shrink-0 accent-brand"
      />
      <span className="flex-1">{label}</span>
      {count !== undefined && <span className="tabular text-[13px] font-normal text-faint">{count}</span>}
    </label>
  );
}

/* ---------------------------------- Halaman -------------------------------- */

type CatalogClientProps = {
  brands: GadgetBrand[]; // gabungan data statis + data dari CMS
  initialBrand: string; // id brand, atau "all"
  initialQuery: string;
  unknownBrand: string; // nama brand yang diminta tapi belum ada datanya
  updatedAt: string;
};

export default function CatalogClient({
  brands,
  initialBrand,
  initialQuery,
  unknownBrand,
  updatedAt,
}: CatalogClientProps) {
  const [query, setQuery] = useState(initialQuery);
  const [brandId, setBrandId] = useState(initialBrand);
  const [sort, setSort] = useState<SortId>("price-desc");

  const allModels = brands.flatMap((brand) =>
    brand.models.map((model) => ({
      brand,
      model,
      title: gadgetTitle(brand.name, model.name),
      maxPrice: getMaxPriceFromBase(model.basePrice),
    }))
  );

  const tokens = query.trim().toLowerCase().split(/\s+/).filter(Boolean);

  const items = allModels
    .filter((item) => {
      if (brandId !== "all" && item.brand.id !== brandId) return false;
      const haystack = `${item.brand.name} ${item.model.name}`.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    })
    .sort((a, b) =>
      sort === "price-desc"
        ? b.maxPrice - a.maxPrice
        : sort === "price-asc"
          ? a.maxPrice - b.maxPrice
          : a.title.localeCompare(b.title)
    );

  return (
    <>
      {/* Judul + pencarian */}
      <div className="border-b border-line bg-paper">
        <div className="mx-auto max-w-[1200px] px-4 py-8 sm:px-6 md:py-9 xl:px-0">
          <Breadcrumbs items={[{ name: "Beranda", href: "/" }, { name: "Jual HP" }]} />
          <div className="mt-3.5 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
            <div>
              <h1 className="text-[30px] font-bold tracking-[-0.025em] text-ink md:text-4xl">Jual HP bekas</h1>
              <p className="mt-2 text-muted">Pilih model HP kamu untuk melihat estimasi harganya.</p>
            </div>
            <div className="relative w-full md:w-[420px]">
              <Search size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Cari model atau merek"
                aria-label="Cari model atau merek"
                className="h-12 w-full rounded-[10px] border border-line bg-white pl-10 pr-4 text-[15px] text-ink outline-none transition placeholder:text-faint focus:border-brand focus:ring-4 focus:ring-brand-tint"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto grid max-w-[1200px] grid-cols-1 gap-5 px-4 pb-24 pt-5 sm:px-6 sm:pt-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10 xl:px-0">
        {/* Filter merek di HP: satu baris chip yang bisa digeser, bukan daftar panjang. */}
        <div
          role="radiogroup"
          aria-label="Merek"
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-6 sm:px-6 lg:hidden"
        >
          {[{ id: "all", name: "Semua", count: allModels.length }, ...brands.map((brand) => ({ id: brand.id, name: brand.name, count: brand.models.length }))].map((option) => {
            const checked = brandId === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="radio"
                aria-checked={checked}
                onClick={() => setBrandId(option.id)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border px-4 py-2 text-sm font-medium transition active:scale-[0.97] ${
                  checked ? "border-brand bg-brand-tint text-brand-dark" : "border-line bg-white text-body"
                }`}
              >
                {option.name}
                <span className={`tabular text-xs ${checked ? "text-brand" : "text-faint"}`}>{option.count}</span>
              </button>
            );
          })}
        </div>

        {/* Filter (layar lebar) */}
        <aside className="hidden space-y-5 lg:sticky lg:top-[92px] lg:block lg:self-start">
          <FilterGroup title="Merek">
            <div role="radiogroup" aria-label="Merek">
              <FilterOption
                name="brand"
                label="Semua merek"
                checked={brandId === "all"}
                count={allModels.length}
                onChange={() => setBrandId("all")}
              />
              {brands.map((brand) => (
                <FilterOption
                  key={brand.id}
                  name="brand"
                  label={brand.name}
                  checked={brandId === brand.id}
                  count={brand.models.length}
                  onChange={() => setBrandId(brand.id)}
                />
              ))}
            </div>
          </FilterGroup>

          <div className="hidden rounded-xl bg-paper p-4 lg:block">
            <p className="text-sm font-semibold text-ink">Model kamu tidak ada?</p>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">
              Kirim pengajuan dengan model terdekat, lalu tulis model sebenarnya di catatan.
            </p>
          </div>
        </aside>

        {/* Hasil */}
        <section className="min-w-0" aria-label="Daftar model">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm font-medium text-body">{items.length} model</p>
            <label className="flex items-center gap-2 text-sm text-muted">
              Urutkan:
              <span className="relative">
                <select
                  value={sort}
                  onChange={(event) => setSort(event.target.value as SortId)}
                  className="appearance-none rounded-lg border border-line bg-white py-2 pl-3 pr-9 text-sm font-medium text-ink outline-none focus:border-brand"
                >
                  {SORTS.map((option) => (
                    <option key={option.id} value={option.id}>
                      {option.label}
                    </option>
                  ))}
                </select>
                <ChevronDown size={15} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted" />
              </span>
            </label>
          </div>

          {unknownBrand && (
            <div role="status" className="fade-in mb-5 rounded-xl border border-amber-line bg-amber-tint px-4 py-3 text-sm text-amber">
              Merek <strong>{unknownBrand}</strong> belum tersedia di katalog. Berikut semua model yang sudah ada.
            </div>
          )}

          {items.length === 0 ? (
            <div className="fade-in rounded-2xl border border-dashed border-line bg-paper px-6 py-16 text-center">
              <SearchX className="mx-auto text-faint" size={36} />
              <p className="mt-4 font-semibold text-ink">Model tidak ditemukan</p>
              <p className="mt-1 text-sm text-muted">Coba kata kunci lain atau pilih “Semua merek”.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setBrandId("all");
                }}
                className="mt-5 rounded-[10px] border border-line bg-white px-5 py-2.5 text-sm font-semibold text-ink transition hover:border-ink active:scale-[0.98]"
              >
                Reset pencarian
              </button>
            </div>
          ) : (
            // Saat filter, pencarian, atau urutan berubah: kartu yang hilang memudar,
            // sisanya meluncur ke posisi barunya (bukan melompat).
            <div className="relative grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
              <AnimatePresence mode="popLayout" initial={false}>
                {items.map((item) => (
                  <motion.div
                    key={item.model.id}
                    layout="position"
                    initial={{ opacity: 0, scale: 0.96 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.96, transition: { duration: 0.16 } }}
                    transition={{ layout: { duration: 0.34, ease: EASE_OUT } }}
                    className="flex"
                  >
                    <Link
                      href={`/gadget/${item.model.id}`}
                      transitionTypes={NAV_FORWARD}
                      className="group flex w-full flex-col overflow-hidden rounded-xl border border-line bg-white transition hover:-translate-y-0.5 hover:border-brand hover:shadow-[0_12px_32px_rgba(15,23,32,0.08)] active:translate-y-0"
                    >
                      <div className="relative flex h-40 items-center justify-center bg-paper p-5 sm:h-[196px]">
                        <PhoneImage
                          name={item.title}
                          brand={item.brand.name}
                          image={item.model.image}
                          sizes="(min-width: 1280px) 220px, (min-width: 768px) 30vw, 50vw"
                          morphId={item.model.id}
                        />
                      </div>
                      <div className="px-3 pb-4 pt-3.5 sm:px-4 sm:pb-[18px] sm:pt-4">
                        <h2 className="text-[15px] font-semibold leading-snug text-ink">{item.title}</h2>
                        <p className="mt-1 text-xs text-muted">Hingga</p>
                        <p className="tabular text-[15px] font-bold text-brand sm:text-[17px]">{formatRupiah(item.maxPrice)}</p>
                      </div>
                    </Link>
                  </motion.div>
                ))}
              </AnimatePresence>
            </div>
          )}

          <p className="mt-6 text-[13px] text-faint">
            Estimasi harga per {updatedAt}. Harga “hingga” untuk memori terbesar dalam kondisi terbaik.
          </p>
        </section>
      </div>
    </>
  );
}
