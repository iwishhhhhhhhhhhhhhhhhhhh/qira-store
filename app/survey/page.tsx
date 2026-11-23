"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import type { GadgetBrand } from "@/data/gadgets";
import Navbar from "@/components/Navbar";
import PhoneImage from "@/components/PhoneImage";
import AnimatedPrice from "@/components/AnimatedPrice";
import PageTransition, { NAV_BACK, NAV_FORWARD } from "@/components/PageTransition";
import { startTopLoader } from "@/components/TopLoader";
import ConditionIllustration, { illustrationFor } from "@/components/ConditionIllustration";
import { Breadcrumbs, Stepper } from "@/components/SellSteps";
import {
  STORAGE_OPTIONS,
  calculateBreakdown,
  formatStorage,
  groupDeductionRules,
  type DeductionGroup,
  type DeductionRule,
} from "@/lib/price-calculator";
import { formatRupiah, formatRupiahShort, gadgetTitle } from "@/lib/format";

function findModel(catalog: GadgetBrand[], modelId: string) {
  for (const brand of catalog) {
    const model = brand.models.find((item) => item.id === modelId);
    if (model) return { brand, model };
  }
  return null;
}

// Judul pertanyaan dan petunjuk per grup (grup bisa ditambah admin, jadi ada cadangan).
function groupCopy(group: DeductionGroup) {
  const name = group.name.toLowerCase();
  if (/layar|screen/.test(name))
    return { question: "Bagaimana kondisi layar HP kamu?", hint: "Lihat layar saat mati di bawah cahaya terang", normal: "Mulus" };
  if (/bodi|body|casing/.test(name))
    return { question: "Bagaimana kondisi bodi HP kamu?", hint: "Periksa bagian belakang dan sisi HP", normal: "Mulus" };
  if (/baterai|battery/.test(name))
    return { question: "Berapa kesehatan baterainya?", hint: "Pengaturan › Baterai › Kesehatan Baterai", normal: "90% ke atas" };
  if (group.mode === "multiple" && /fungsi/.test(name))
    return { question: "Ada fungsi yang bermasalah?", hint: "Pilih semua yang bermasalah. Lewati jika semuanya normal.", normal: "Normal" };
  return {
    question: group.name,
    hint: group.mode === "multiple" ? "Pilih jika berlaku" : "Pilih satu",
    normal: "Normal, tidak ada masalah",
  };
}

function impactLabel(rule: DeductionRule) {
  return rule.type === "percent" ? `−${rule.value}%` : `−${formatRupiahShort(rule.value)}`;
}

function Notice({ children }: { children: React.ReactNode }) {
  return (
    <main className="min-h-screen bg-paper text-body">
      <Navbar />
      <div className="fade-in mx-auto mt-16 max-w-xl rounded-2xl border border-line bg-white p-8 text-center">
        {children}
      </div>
    </main>
  );
}

// Kerangka halaman saat data HP & kondisi masih dimuat, supaya tata letaknya
// tidak melompat ketika isi aslinya muncul.
function Bone({ className = "" }: { className?: string }) {
  return <span aria-hidden className={`block rounded-md bg-line-2 motion-safe:animate-pulse ${className}`} />;
}

function SurveySkeleton() {
  return (
    <main className="min-h-screen bg-paper text-body" aria-busy="true">
      <Navbar />
      <div className="mx-auto max-w-[1200px] px-4 pb-24 pt-8 sm:px-6 xl:px-0">
        <p className="sr-only">Memuat data...</p>
        <Bone className="h-4 w-56" />
        <Bone className="mt-8 h-8 w-80 max-w-full" />
        <Bone className="mt-3 h-4 w-96 max-w-full" />
        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
          <ConditionsSkeleton />
          <div className="hidden rounded-2xl border border-line bg-white p-5 lg:block">
            <Bone className="h-[68px] w-full" />
            <Bone className="mt-5 h-4 w-2/3" />
            <Bone className="mt-3 h-4 w-1/2" />
            <Bone className="mt-8 h-9 w-3/4" />
          </div>
        </div>
      </div>
    </main>
  );
}

function ConditionsSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      {[0, 1].map((key) => (
        <div key={key} className="rounded-2xl border border-line bg-white p-4 sm:p-6">
          <div className="flex items-center gap-3">
            <Bone className="h-[30px] w-[30px] rounded-[9px]" />
            <div className="flex-1">
              <Bone className="h-4 w-60 max-w-full" />
              <Bone className="mt-2 h-3 w-40" />
            </div>
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[0, 1, 2, 3].map((tile) => (
              <Bone key={tile} className="h-40 rounded-[14px]" />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* --------------------------------- Kartu ---------------------------------- */

function ConditionTile({
  label,
  impact,
  illustration,
  selected,
  multiple,
  onSelect,
}: {
  label: string;
  impact: string | null;
  illustration: ReturnType<typeof illustrationFor>;
  selected: boolean;
  multiple: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      role={multiple ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onSelect}
      className={`group relative flex flex-col items-center overflow-hidden rounded-[14px] border text-center transition active:scale-[0.98] focus:outline-none focus-visible:ring-4 focus-visible:ring-brand-tint ${
        selected
          ? "border-brand bg-brand-tint ring-1 ring-brand"
          : "border-line bg-white hover:-translate-y-0.5 hover:border-faint hover:shadow-[0_8px_20px_rgba(35,35,35,0.06)]"
      }`}
    >
      <span
        aria-hidden
        className={`absolute right-3 top-3 flex h-[22px] w-[22px] items-center justify-center transition-colors ${multiple ? "rounded-md" : "rounded-full"} ${
          selected ? "bg-brand text-white" : "border-[1.5px] border-[#cbc4bc] bg-white"
        }`}
      >
        {selected && <Check size={13} strokeWidth={3} className="pop-in" />}
      </span>

      <span className="mt-9 px-3 text-[15px] font-semibold leading-snug text-ink">{label}</span>
      <span
        className={`tabular mt-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors ${
          impact
            ? `text-amber ${selected ? "bg-white" : "bg-amber-tint"}`
            : `text-brand-dark ${selected ? "bg-white" : "bg-brand-tint"}`
        }`}
      >
        {impact ?? "Tanpa potongan"}
      </span>

      <ConditionIllustration
        kind={illustration}
        className="mt-auto w-full max-w-[170px] pt-2 transition-transform duration-300 group-hover:scale-[1.03]"
      />
    </button>
  );
}

/* --------------------------------- Halaman -------------------------------- */

function SurveyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Dari halaman pilih memori: /survey?brand=apple&model=iphone15pro&storage=256GB
  const modelParam = (searchParams.get("model") ?? "").toLowerCase();
  const storageParam = (searchParams.get("storage") ?? "").toUpperCase();
  const storage = STORAGE_OPTIONS.find((option) => option === storageParam) ?? "";

  // Semua data dibaca dari database lewat API.
  const [catalog, setCatalog] = useState<GadgetBrand[]>([]);
  const [catalogReady, setCatalogReady] = useState(false);

  const [rules, setRules] = useState<DeductionRule[]>([]);
  const [rulesLoading, setRulesLoading] = useState(true);
  const [rulesError, setRulesError] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  // Ambil daftar HP dari database.
  useEffect(() => {
    let cancelled = false;

    fetch("/api/gadgets", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Gagal memuat gadget.");
        return response.json();
      })
      .then((data: { brands?: GadgetBrand[] }) => {
        if (cancelled) return;
        setCatalog(Array.isArray(data.brands) ? data.brands : []);
      })
      .catch(() => {
        /* katalog tetap kosong -> tampil "HP tidak ditemukan" */
      })
      .finally(() => {
        if (!cancelled) setCatalogReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Ambil aturan potongan yang diatur admin.
  useEffect(() => {
    let cancelled = false;

    fetch("/api/deduction-rules", { cache: "no-store" })
      .then((response) => {
        if (!response.ok) throw new Error("Gagal memuat aturan.");
        return response.json();
      })
      .then((data: { rules?: DeductionRule[] }) => {
        if (cancelled) return;
        setRules(Array.isArray(data.rules) ? data.rules : []);
      })
      .catch(() => {
        if (cancelled) return;
        setRules([]);
        setRulesError(true);
      })
      .finally(() => {
        if (!cancelled) setRulesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  // Memori belum dipilih -> kembali ke halaman pilih memori.
  useEffect(() => {
    if (modelParam && !storage) {
      router.replace(`/gadget/${modelParam}`);
    }
  }, [modelParam, storage, router]);

  const groups = groupDeductionRules(rules);
  const found = modelParam ? findModel(catalog, modelParam) : null;

  // Pilih satu kondisi dalam grup (atau "" untuk kondisi normal).
  const selectSingle = (group: DeductionGroup, ruleId: string) => {
    setSelectedIds((current) => [
      ...current.filter((id) => !group.rules.some((rule) => rule.id === id)),
      ...(ruleId ? [ruleId] : []),
    ]);
  };

  // Centang / hapus centang kondisi pada grup "boleh beberapa".
  const toggleMultiple = (ruleId: string) => {
    setSelectedIds((current) =>
      current.includes(ruleId)
        ? current.filter((id) => id !== ruleId)
        : [...current, ruleId]
    );
  };

  /* ---------------------------- Kondisi khusus ---------------------------- */

  if (!modelParam) {
    return (
      <Notice>
        <h1 className="text-xl font-bold text-ink">Pilih HP dulu</h1>
        <p className="mt-2 text-sm text-muted">Pilih HP yang ingin kamu jual dari katalog.</p>
        <Link href="/catalog" className="mt-6 inline-block rounded-[10px] bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand-dark">
          Buka Katalog
        </Link>
      </Notice>
    );
  }

  if (!found) {
    return catalogReady ? (
      <Notice>
        <h1 className="text-xl font-bold text-ink">HP tidak ditemukan</h1>
        <p className="mt-2 text-sm text-muted">Model ini belum tersedia atau sudah dinonaktifkan.</p>
        <Link href="/catalog" className="mt-6 inline-block rounded-[10px] bg-brand px-6 py-3 text-sm font-semibold text-white hover:bg-brand-dark">
          Kembali ke Katalog
        </Link>
      </Notice>
    ) : (
      <SurveySkeleton />
    );
  }

  if (!storage) {
    return (
      <Notice>
        <p className="text-sm text-muted">Mengarahkan ke pilihan memori...</p>
      </Notice>
    );
  }

  /* ------------------------------- Tampilan ------------------------------- */

  const { brand, model } = found;
  const title = gadgetTitle(brand.name, model.name);

  // Estimasi dihitung ulang setiap kali pilihan berubah.
  const result = calculateBreakdown({
    storage,
    deductions: rules.filter((rule) => selectedIds.includes(rule.id)),
    basePrice: model.basePrice,
  });
  const canContinue = !rulesLoading && !rulesError && result !== null && result.total > 0;

  const handleContinue = () => {
    if (!result || !canContinue) return;

    const params = new URLSearchParams({
      brand: brand.name,
      model: model.name,
      modelId: model.id,
      storage,
      // Hanya untuk tampilan; server menghitung ulang harga.
      price: String(result.total),
      conditions: result.deductions.map((line) => line.id).join(","),
    });

    const href = `/sell?${params.toString()}`;
    startTopLoader(href);
    router.push(href, { transitionTypes: NAV_FORWARD });
  };

  return (
    <main className="min-h-screen bg-paper text-body">
      <Navbar />

      <div className="fade-in mx-auto max-w-[1200px] px-4 pb-32 pt-8 sm:px-6 lg:pb-24 xl:px-0">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <Breadcrumbs
            items={[
              { name: "Beranda", href: "/" },
              { name: "Jual HP", href: "/catalog" },
              { name: model.name, href: `/gadget/${model.id}` },
              { name: "Kondisi" },
            ]}
          />
          <Stepper active={3} />
        </div>

        <h1 className="mt-6 text-[28px] font-bold tracking-[-0.02em] text-ink md:text-[32px]">
          Bagaimana kondisi HP kamu?
        </h1>
        <p className="mt-2 text-muted">
          Pilih gambar yang paling mirip dengan HP kamu. Estimasi langsung berubah.
        </p>

        <div className="mt-6 grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-8">
          {/* Pilihan kondisi */}
          <div className="space-y-4">
            {rulesLoading ? (
              <>
                <p className="sr-only">Memuat pilihan kondisi...</p>
                <ConditionsSkeleton />
              </>
            ) : rulesError ? (
              <div role="alert" className="rounded-2xl border border-amber-line bg-amber-tint p-6 text-sm text-amber">
                Pilihan kondisi gagal dimuat dari server. Muat ulang halaman ini untuk mencoba lagi.
              </div>
            ) : groups.length === 0 ? (
              <div className="rounded-2xl border border-line bg-white p-6 text-sm text-muted">
                Tidak ada pengecekan kondisi saat ini. Estimasi dihitung dari model dan memori saja.
              </div>
            ) : (
              groups.map((group, index) => {
                const copy = groupCopy(group);
                const multiple = group.mode === "multiple";
                const selectedInGroup = group.rules.find((rule) => selectedIds.includes(rule.id))?.id ?? "";
                const tileCount = group.rules.length + (multiple ? 0 : 1);

                return (
                  <fieldset
                    key={group.name}
                    style={{ "--i": index } as React.CSSProperties}
                    className="rise-in rounded-2xl border border-line bg-white p-4 sm:p-6"
                  >
                    <legend className="sr-only">{copy.question}</legend>
                    <div className="flex items-center gap-3">
                      <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[9px] bg-ink text-sm font-semibold text-white">
                        {index + 1}
                      </span>
                      <div>
                        <p className="text-lg font-semibold tracking-[-0.01em] text-ink">{copy.question}</p>
                        <p className="text-[13px] text-muted">{copy.hint}</p>
                      </div>
                    </div>

                    <div
                      role={multiple ? "group" : "radiogroup"}
                      aria-label={copy.question}
                      className={`mt-5 grid grid-cols-2 gap-3 ${tileCount >= 4 ? "md:grid-cols-4" : "md:grid-cols-3"}`}
                    >
                      {!multiple && (
                        <ConditionTile
                          label={copy.normal}
                          impact={null}
                          illustration={illustrationFor(group.name, null)}
                          selected={selectedInGroup === ""}
                          multiple={false}
                          onSelect={() => selectSingle(group, "")}
                        />
                      )}
                      {group.rules.map((rule) => (
                        <ConditionTile
                          key={rule.id}
                          label={rule.label}
                          impact={impactLabel(rule)}
                          illustration={illustrationFor(group.name, rule.label)}
                          selected={multiple ? selectedIds.includes(rule.id) : selectedInGroup === rule.id}
                          multiple={multiple}
                          onSelect={() => (multiple ? toggleMultiple(rule.id) : selectSingle(group, rule.id))}
                        />
                      ))}
                    </div>
                  </fieldset>
                );
              })
            )}
          </div>

          {/* Ringkasan harga */}
          <aside
            aria-live="polite"
            className="rounded-2xl border border-line bg-white shadow-[0_12px_32px_rgba(35,35,35,0.05)] lg:sticky lg:top-[92px]"
          >
            <div className="flex items-center gap-3.5 border-b border-line-2 p-5">
              <div className="relative flex h-[68px] w-[52px] shrink-0 items-center justify-center rounded-[10px] bg-paper p-1.5">
                {/* "Ubah" -> foto kecil ini membesar kembali ke halaman memori */}
                <PhoneImage name={title} brand={brand.name} image={model.image} sizes="96px" morphId={model.id} />
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-ink">{title}</p>
                <p className="text-[13px] text-muted">Memori {formatStorage(storage)}</p>
              </div>
              <Link
                href={`/gadget/${model.id}`}
                transitionTypes={NAV_BACK}
                className="-my-2 py-2 pl-2 text-sm font-semibold text-brand transition-colors hover:text-brand-dark"
              >
                Ubah
              </Link>
            </div>

            {result ? (
              <>
                <p className="px-5 pt-5 text-[13px] font-semibold text-ink">Rincian harga</p>
                {/* Baris potongan muncul/hilang dengan halus saat kondisi dipilih. */}
                <dl className="px-5 pb-1 text-sm">
                  <div className="flex justify-between gap-4 pt-3">
                    <dt className="text-muted">Harga dasar model</dt>
                    <dd className="tabular font-medium text-body">{formatRupiah(result.basePrice)}</dd>
                  </div>
                  {result.storageAdjustment > 0 && (
                    <div className="flex justify-between gap-4 pt-3">
                      <dt className="text-muted">Tambahan memori {formatStorage(storage)}</dt>
                      <dd className="tabular shrink-0 font-medium text-brand">+ {formatRupiah(result.storageAdjustment)}</dd>
                    </div>
                  )}
                  <AnimatePresence initial={false}>
                    {result.deductions.map((line) => (
                      <motion.div
                        key={line.id}
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0, transition: { duration: 0.18 } }}
                        className="overflow-hidden"
                      >
                        <div className="flex justify-between gap-4 pt-3">
                          <dt className="text-muted">
                            {line.group_name}: {line.label.toLowerCase()}
                            {line.type === "percent" ? ` (${line.value}%)` : ""}
                          </dt>
                          <dd className="tabular shrink-0 font-medium text-amber">− {formatRupiah(line.amount)}</dd>
                        </div>
                      </motion.div>
                    ))}
                    {result.deductions.length === 0 && (
                      <motion.div
                        key="none"
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: "auto", opacity: 1 }}
                        exit={{ height: 0, opacity: 0, transition: { duration: 0.18 } }}
                        className="overflow-hidden text-muted"
                      >
                        <p className="pt-3">Belum ada potongan kondisi.</p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </dl>

                <div className="p-5">
                  <div className="h-px bg-line-2" />
                  <p className="mt-4 text-[13px] text-muted">Estimasi harga</p>
                  <AnimatedPrice
                    value={result.total}
                    className="tabular mt-1 block text-[34px] font-bold leading-none tracking-[-0.02em] text-ink"
                  />

                  {result.total <= 0 && (
                    <p className="fade-in mt-3 rounded-lg bg-amber-tint px-3 py-2 text-[13px] text-amber">
                      Total potongan melebihi harga HP. Silakan hubungi tim Qira Store.
                    </p>
                  )}

                  <button
                    type="button"
                    onClick={handleContinue}
                    disabled={!canContinue}
                    className="mt-5 hidden w-full items-center justify-center gap-2 rounded-[10px] bg-brand px-6 py-4 font-semibold text-white transition hover:bg-brand-dark enabled:active:scale-[0.98] disabled:cursor-not-allowed disabled:bg-line disabled:text-faint lg:flex"
                  >
                    Lanjut ajukan penjualan <ArrowRight size={16} />
                  </button>
                  <p className="mt-4 text-xs leading-relaxed text-faint">
                    Harga akhir ditentukan setelah HP diperiksa. Jika kondisinya sesuai, harganya sama
                    dengan estimasi.
                  </p>
                </div>
              </>
            ) : (
              <p className="p-5 text-sm text-muted">Harga model ini belum tersedia. Silakan pilih model lain.</p>
            )}
          </aside>
        </div>
      </div>

      {/* Bar bawah di HP: total + tombol lanjut selalu terlihat */}
      {result && (
        <motion.div
          initial={{ y: "100%" }}
          animate={{ y: 0, transition: { duration: 0.36, delay: 0.2 } }}
          className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden"
        >
          <div className="mx-auto flex max-w-[1200px] items-center gap-4">
            <div className="min-w-0 flex-1">
              <p className="text-xs text-muted">Estimasi harga</p>
              <AnimatedPrice value={result.total} className="tabular block text-xl font-bold text-ink" />
            </div>
            <button
              type="button"
              onClick={handleContinue}
              disabled={!canContinue}
              className="inline-flex items-center gap-2 rounded-[10px] bg-brand px-5 py-3 font-semibold text-white transition enabled:active:scale-[0.97] disabled:bg-line disabled:text-faint"
            >
              Lanjut <ArrowRight size={16} />
            </button>
          </div>
        </motion.div>
      )}
    </main>
  );
}

// useSearchParams wajib dibungkus Suspense agar build Next.js tidak error.
export default function SurveyPage() {
  return (
    <PageTransition>
      <Suspense fallback={<SurveySkeleton />}>
        <SurveyForm />
      </Suspense>
    </PageTransition>
  );
}
