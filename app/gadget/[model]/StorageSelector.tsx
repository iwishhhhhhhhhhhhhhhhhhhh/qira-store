"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";
import PhoneImage from "@/components/PhoneImage";
import { startTopLoader } from "@/components/TopLoader";
import { NAV_FORWARD } from "@/components/PageTransition";
import { Breadcrumbs, Stepper } from "@/components/SellSteps";
import {
  STORAGE_OPTIONS,
  formatStorage,
  getMaxPriceFromBase,
  getStorageAdjustment,
} from "@/lib/price-calculator";
import { formatRupiah } from "@/lib/format";

type StorageSelectorProps = {
  brandId: string;
  modelId: string;
  brandName: string;
  modelName: string;
  title: string;
  image?: string;
  basePrice: number;
  requests: number;
};

export default function StorageSelector({
  brandId,
  modelId,
  brandName,
  modelName,
  title,
  image,
  basePrice,
  requests,
}: StorageSelectorProps) {
  const router = useRouter();
  const [storage, setStorage] = useState("");

  const handleContinue = () => {
    if (!storage) return;

    const params = new URLSearchParams({
      brand: brandId,
      model: modelId,
      storage,
    });

    const href = `/survey?${params.toString()}`;
    startTopLoader(href);
    router.push(href, { transitionTypes: NAV_FORWARD });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 sm:px-6 xl:px-0">
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <Breadcrumbs
          items={[
            { name: "Beranda", href: "/" },
            { name: "Jual HP", href: "/catalog" },
            { name: modelName },
          ]}
        />
        <Stepper active={2} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[460px_minmax(0,1fr)] lg:gap-8">
        {/* Foto HP: "datang" dari kartu yang diklik di katalog/beranda */}
        <div className="relative flex h-72 items-center justify-center rounded-2xl border border-line bg-white p-8 sm:h-96 lg:h-[520px] lg:p-16">
          <PhoneImage name={title} brand={brandName} image={image} sizes="(min-width: 1024px) 460px, 90vw" preload morphId={modelId} />
        </div>

        {/* Detail + pilihan memori */}
        <div className="lg:pt-2">
          <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-brand">{brandName}</p>
          <h1 className="mt-2.5 text-[32px] font-bold tracking-[-0.025em] text-ink md:text-[40px]">{title}</h1>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2">
            <span className="text-muted">Dapatkan hingga</span>
            <span className="tabular text-[22px] font-bold text-brand">{formatRupiah(getMaxPriceFromBase(basePrice))}</span>
          </p>
          {requests > 0 && (
            <p className="mt-2 text-sm text-muted">
              <span className="font-semibold text-body">{requests.toLocaleString("id-ID")} pengajuan</span>{" "}
              sudah masuk untuk HP ini
            </p>
          )}

          <fieldset className="mt-7">
            <legend className="text-[15px] font-semibold text-ink">Pilih memori (storage)</legend>
            <div role="radiogroup" aria-label="Pilih memori" className="mt-3 grid grid-cols-2 gap-3">
              {STORAGE_OPTIONS.map((option) => {
                const active = storage === option;
                const extra = getStorageAdjustment(option);

                return (
                  <button
                    key={option}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => setStorage(option)}
                    className={`rounded-xl border px-[18px] py-4 text-left transition active:scale-[0.98] ${
                      active
                        ? "border-brand bg-brand-tint ring-1 ring-brand"
                        : "border-line bg-white hover:border-faint"
                    }`}
                  >
                    <span className="flex items-center justify-between gap-3">
                      <span className="text-[17px] font-semibold text-ink">{formatStorage(option)}</span>
                      <span
                        aria-hidden
                        className={`h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px] transition-[border-width,border-color] duration-200 ${
                          active ? "border-[5px] border-brand bg-white" : "border-[#cbc4bc] bg-white"
                        }`}
                      />
                    </span>
                    <span className={`tabular mt-1 block text-[13px] ${active ? "text-brand-dark" : "text-muted"}`}>
                      {extra > 0 ? `+ ${formatRupiah(extra)}` : "Harga dasar"}
                    </span>
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-[13px] text-faint">
              Tidak tahu memorinya? Buka Pengaturan › Umum › Info (iPhone) atau Pengaturan › Tentang ponsel.
            </p>
          </fieldset>

          <div className="mt-7 flex flex-col gap-4 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
            <p key={storage || "none"} className="fade-in text-sm text-muted">
              {storage
                ? `Memori dipilih: ${formatStorage(storage)}. Berikutnya isi kondisi HP.`
                : "Pilih memori dulu untuk lanjut ke kondisi HP."}
            </p>
            <button
              type="button"
              onClick={handleContinue}
              disabled={!storage}
              className="group inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] bg-brand px-6 py-4 font-semibold text-white transition hover:bg-brand-dark enabled:active:scale-[0.98] focus:outline-none focus:ring-4 focus:ring-brand-tint disabled:cursor-not-allowed disabled:bg-line disabled:text-faint"
            >
              Lanjut ke kondisi <ArrowRight size={16} className="transition-transform group-enabled:group-hover:translate-x-0.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
