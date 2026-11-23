import Link from "next/link";
import { Check } from "lucide-react";
import { NAV_BACK } from "@/components/PageTransition";

const STEPS = ["Model", "Memori", "Kondisi", "Data diri"];

// Penanda langkah alur jual: 1 Model, 2 Memori, 3 Kondisi, 4 Data diri.
export function Stepper({ active }: { active: 1 | 2 | 3 | 4 }) {
  return (
    <ol aria-label="Langkah penjualan" className="flex items-center">
      {STEPS.map((label, index) => {
        const step = index + 1;
        const done = step < active;
        const current = step === active;

        return (
          <li key={label} className="flex items-center">
            {index > 0 && (
              <span aria-hidden className="relative mx-2 h-0.5 w-5 overflow-hidden bg-line sm:mx-2.5 sm:w-12">
                {/* Garis menuju langkah sekarang terisi saat halaman dibuka. */}
                {(done || current) && <span className={`absolute inset-0 bg-brand ${current ? "grow-x" : ""}`} />}
              </span>
            )}
            <span
              aria-current={current ? "step" : undefined}
              className="flex items-center gap-2"
            >
              <span
                className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[13px] font-semibold ${
                  done || current
                    ? "bg-brand text-white"
                    : "border-[1.5px] border-line bg-white text-faint"
                }`}
              >
                {done ? <Check size={14} strokeWidth={3} /> : step}
              </span>
              <span
                className={`hidden text-sm sm:inline ${
                  current ? "font-semibold text-ink" : done ? "font-medium text-ink" : "font-medium text-faint"
                }`}
              >
                {label}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function Breadcrumbs({ items }: { items: { name: string; href?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb">
      <ol className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
        {items.map((item, index) => (
          <li key={item.name} className="flex items-center gap-2">
            {index > 0 && <span className="text-faint">/</span>}
            {item.href ? (
              // Breadcrumb selalu naik ke halaman sebelumnya -> transisi "kembali".
              <Link href={item.href} transitionTypes={NAV_BACK} className="transition-colors hover:text-ink">
                {item.name}
              </Link>
            ) : (
              <span className="font-medium text-body">{item.name}</span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
