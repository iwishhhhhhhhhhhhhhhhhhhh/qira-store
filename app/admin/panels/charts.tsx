"use client";

/*
 * Grafik ringan tanpa library untuk dashboard admin.
 * Aturan: garis 2px, batang maks 24px dengan ujung membulat 4px, celah 2px
 * antar batang, garis bantu tipis, teks memakai warna teks (bukan warna data),
 * dan setiap nilai bisa dibaca lewat tooltip / tabel.
 */

import { useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { cx } from "./ui";

const fmt = new Intl.NumberFormat("id-ID");
const fmtCompact = new Intl.NumberFormat("id-ID", { notation: "compact", maximumFractionDigits: 1 });

export function formatTick(value: number) {
  return value >= 10_000 ? fmtCompact.format(value) : fmt.format(value);
}

// Angka atas sumbu yang bulat (1, 2, 5 × 10^n) dengan 4 jarak yang sama.
export function niceScale(maxValue: number, intervals = 4) {
  if (maxValue <= 0) return { max: intervals, ticks: Array.from({ length: intervals + 1 }, (_, i) => i) };
  const raw = maxValue / intervals;
  const exp = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / exp;
  const step = Math.max(1, (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * exp);
  return { max: step * intervals, ticks: Array.from({ length: intervals + 1 }, (_, i) => i * step) };
}

/* ------------------------------- Grafik garis ----------------------------- */

export type LineSeries = {
  id: string;
  label: string;
  /** Warna data, mis. "var(--adm-s1)". */
  color: string;
  values: number[];
  area?: boolean;
};

const VB_W = 1000;
const VB_H = 1000;

export function LineChart({
  labels,
  series,
  height = 240,
  ariaLabel,
}: {
  labels: string[];
  series: LineSeries[];
  height?: number;
  ariaLabel: string;
}) {
  const [active, setActive] = useState<number | null>(null);
  const n = labels.length;
  const { max, ticks } = niceScale(Math.max(0, ...series.flatMap((s) => s.values)));

  const xPct = (i: number) => (n <= 1 ? 50 : (i / (n - 1)) * 100);
  const yPct = (v: number) => (v / max) * 100;

  const path = (values: number[]) =>
    values
      .map((v, i) => `${i ? "L" : "M"}${(xPct(i) / 100) * VB_W},${VB_H - (yPct(v) / 100) * VB_H}`)
      .join(" ");

  function pick(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width));
    setActive(n <= 1 ? 0 : Math.round(ratio * (n - 1)));
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
      event.preventDefault();
      const step = event.key === "ArrowRight" ? 1 : -1;
      setActive((current) => Math.min(n - 1, Math.max(0, (current ?? n - 1) + step)));
    }
  }

  const labelEvery = Math.max(1, Math.ceil(n / 7));
  const shownLabels = labels
    .map((label, i) => ({ label, i }))
    .filter(({ i }) => i % labelEvery === 0 || i === n - 1)
    .filter(({ i }, index, all) => !(i !== n - 1 && index === all.length - 2 && n - 1 - i < labelEvery / 2));

  const right = active !== null && xPct(active) > 62;

  return (
    <div>
      {/* Legenda (selalu ada untuk 2+ seri) */}
      {series.length > 1 && (
        <div className="mb-4 flex flex-wrap gap-x-5 gap-y-1 text-xs text-adm-fg-2">
          {series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-2">
              <span className="h-0.5 w-3.5 rounded-full" style={{ background: s.color }} />
              {s.label}
            </span>
          ))}
        </div>
      )}

      <div className="flex gap-3">
        {/* Sumbu Y */}
        <div className="relative w-8 shrink-0 text-right text-[11px] tabular-nums text-adm-fg-3" style={{ height }}>
          {ticks.map((tick) => (
            <span key={tick} className="absolute right-0 translate-y-1/2 leading-none" style={{ bottom: `${yPct(tick)}%` }}>
              {formatTick(tick)}
            </span>
          ))}
        </div>

        <div className="relative min-w-0 flex-1">
          <div className="relative" style={{ height }}>
            {/* Garis bantu */}
            {ticks.map((tick) => (
              <div
                key={tick}
                className={cx("absolute inset-x-0 border-t", tick === 0 ? "border-adm-line-strong" : "border-adm-line")}
                style={{ bottom: `${yPct(tick)}%` }}
              />
            ))}

            <svg
              viewBox={`0 0 ${VB_W} ${VB_H}`}
              preserveAspectRatio="none"
              overflow="visible"
              className="absolute inset-0 h-full w-full"
              aria-hidden
            >
              {series.map((s) =>
                s.area ? (
                  <path
                    key={`${s.id}-area`}
                    d={`${path(s.values)} L${(xPct(n - 1) / 100) * VB_W},${VB_H} L${(xPct(0) / 100) * VB_W},${VB_H} Z`}
                    fill={s.color}
                    fillOpacity={0.1}
                  />
                ) : null
              )}
              {series.map((s) => (
                <path
                  key={s.id}
                  d={path(s.values)}
                  fill="none"
                  stroke={s.color}
                  strokeWidth={2}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                  vectorEffect="non-scaling-stroke"
                />
              ))}
            </svg>

            {/* Lapisan hover: garis silang + titik + tooltip */}
            {active !== null && (
              <>
                <div className="pointer-events-none absolute inset-y-0 w-px bg-adm-fg-3/50" style={{ left: `${xPct(active)}%` }} />
                {series.map((s) => (
                  <span
                    key={s.id}
                    className="pointer-events-none absolute size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full ring-2 ring-adm-surface"
                    style={{ left: `${xPct(active)}%`, bottom: `${yPct(s.values[active] ?? 0)}%`, background: s.color }}
                  />
                ))}
                <div
                  className="pointer-events-none absolute top-2 z-10 min-w-36 rounded-lg border border-adm-line bg-adm-surface px-3 py-2 text-xs shadow-lg"
                  style={{
                    left: `${xPct(active)}%`,
                    transform: right ? "translateX(calc(-100% - 12px))" : "translateX(12px)",
                  }}
                >
                  <p className="mb-1.5 text-adm-fg-3">{labels[active]}</p>
                  {series.map((s) => (
                    <p key={s.id} className="flex items-center gap-2 py-0.5">
                      <span className="h-0.5 w-3 rounded-full" style={{ background: s.color }} />
                      <span className="font-semibold tabular-nums text-adm-fg">{fmt.format(s.values[active] ?? 0)}</span>
                      <span className="text-adm-fg-2">{s.label}</span>
                    </p>
                  ))}
                </div>
              </>
            )}

            <div
              role="img"
              aria-label={ariaLabel}
              tabIndex={0}
              onPointerMove={pick}
              onPointerDown={pick}
              onPointerLeave={() => setActive(null)}
              onFocus={() => setActive(n - 1)}
              onBlur={() => setActive(null)}
              onKeyDown={onKey}
              className="absolute inset-0 cursor-crosshair rounded outline-none focus-visible:ring-2 focus-visible:ring-adm-accent/40"
            />
          </div>

          {/* Sumbu X */}
          <div className="relative mt-2 h-4 text-[11px] text-adm-fg-3">
            {shownLabels.map(({ label, i }) => (
              <span
                key={i}
                className="absolute whitespace-nowrap"
                style={{
                  left: `${xPct(i)}%`,
                  transform: i === 0 && n > 1 ? "none" : i === n - 1 && n > 1 ? "translateX(-100%)" : "translateX(-50%)",
                }}
              >
                {label}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

/* --------------------------------- Sparkline ------------------------------ */

export function Sparkline({ values, className }: { values: number[]; className?: string }) {
  if (values.length < 2) return null;
  const max = Math.max(1, ...values);
  const w = 120;
  const h = 32;
  const points = values.map((v, i) => [(i / (values.length - 1)) * w, h - 2 - (v / max) * (h - 4)] as const);
  const d = points.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  const [lx, ly] = points[points.length - 1];

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className={cx("h-8 w-[120px] overflow-visible", className)} aria-hidden>
      <path d={`${d} L${w},${h} L0,${h} Z`} fill="var(--adm-s1)" fillOpacity={0.1} />
      <path d={d} fill="none" stroke="var(--adm-fg-3)" strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lx} cy={ly} r={3.5} fill="var(--adm-s1)" stroke="var(--adm-surface)" strokeWidth={2} />
    </svg>
  );
}

/* ------------------------------ Grafik kolom ------------------------------ */

export function ColumnChart({
  items,
  height = 112,
  axis,
  format,
}: {
  items: { key: string | number; label: string; value: number }[];
  height?: number;
  axis?: { index: number; label: string }[];
  format: (item: { label: string; value: number }) => ReactNode;
}) {
  const max = Math.max(1, ...items.map((item) => item.value));
  return (
    <div>
      <div className="flex items-end gap-0.5 border-b border-adm-line-strong" style={{ height }}>
        {items.map((item) => (
          <div key={item.key} tabIndex={0} className="group relative flex h-full flex-1 items-end justify-center outline-none">
            <div
              className="w-full max-w-6 rounded-t bg-adm-s1 opacity-90 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              style={{ height: `${(item.value / max) * 100}%`, minHeight: item.value ? 2 : 0 }}
            />
            <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1.5 hidden -translate-x-1/2 whitespace-nowrap rounded-md border border-adm-line bg-adm-surface px-2.5 py-1.5 text-xs text-adm-fg shadow-lg group-hover:block group-focus-visible:block">
              {format(item)}
            </div>
          </div>
        ))}
      </div>
      {axis && (
        <div className="relative mt-1.5 h-4 text-[11px] tabular-nums text-adm-fg-3">
          {axis.map((tick) => (
            <span
              key={tick.index}
              className="absolute -translate-x-1/2"
              style={{ left: `${((tick.index + 0.5) / items.length) * 100}%` }}
            >
              {tick.label}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

/* --------------------------------- Bar list ------------------------------- */

export type BarItem = { label: string; count: number };

export function BarList({
  items,
  empty,
  format,
  icon,
}: {
  items: BarItem[];
  empty: ReactNode;
  format?: (label: string) => ReactNode;
  icon?: (label: string) => ReactNode;
}) {
  if (items.length === 0) return <div className="py-8 text-center text-[13px] text-adm-fg-3">{empty}</div>;
  const max = Math.max(...items.map((item) => item.count));
  const total = items.reduce((sum, item) => sum + item.count, 0);

  return (
    <ul className="space-y-1">
      {items.map((item) => (
        <li key={item.label} className="relative flex h-8 items-center justify-between gap-3 px-2.5 text-[13px]">
          <span
            className="absolute inset-y-0 left-0 rounded bg-adm-s1/12 transition-[width] duration-500"
            style={{ width: `${(item.count / max) * 100}%` }}
          />
          <span className="relative flex min-w-0 items-center gap-2 text-adm-fg" title={item.label}>
            {icon?.(item.label)}
            <span className="truncate">{format ? format(item.label) : item.label}</span>
          </span>
          <span className="relative flex shrink-0 items-baseline gap-2 tabular-nums">
            <span className="font-medium text-adm-fg">{fmt.format(item.count)}</span>
            <span className="w-9 text-right text-xs text-adm-fg-3">{Math.round((item.count / total) * 100)}%</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ----------------------------- Batang bersegmen --------------------------- */

export function SegmentBar({
  parts,
  label,
}: {
  parts: { key: string; label: string; value: number; className: string }[];
  label: string;
}) {
  const total = parts.reduce((sum, part) => sum + part.value, 0);
  return (
    <div role="img" aria-label={label} className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-adm-hover">
      {total > 0 &&
        parts
          .filter((part) => part.value > 0)
          .map((part) => (
            <div
              key={part.key}
              title={`${part.label}: ${fmt.format(part.value)} (${Math.round((part.value / total) * 100)}%)`}
              className={cx("h-full rounded-full", part.className)}
              style={{ width: `${(part.value / total) * 100}%` }}
            />
          ))}
    </div>
  );
}
