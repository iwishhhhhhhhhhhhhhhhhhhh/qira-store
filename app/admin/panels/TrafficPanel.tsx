"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Compass,
  ExternalLink,
  FileWarning,
  Filter,
  Globe,
  Laptop,
  Link2,
  Megaphone,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  TrendingUp,
  Wrench,
  type LucideIcon,
} from "lucide-react";
import { ApiError, formatNumber, request, timeAgo } from "./shared";
import {
  Alert,
  Badge,
  Card,
  CardHeader,
  Delta,
  EmptyState,
  Segmented,
  Skeleton,
  buttonClass,
  cx,
  tableClass,
  tdClass,
  thClass,
  theadClass,
  trClass,
} from "./ui";
import { BarList, ColumnChart, LineChart } from "./charts";

/* ------------------------------- Tipe data -------------------------------- */

type Count = { label: string; count: number };

type Analytics = {
  setupRequired?: boolean;
  range: string;
  includeLocal: boolean;
  totals: {
    pageviews: number;
    visitors: number;
    sessions: number;
    avgDurationMs: number;
    bounceRate: number;
    viewsPerSession: number;
    submissions: number | null;
    conversionRate: number | null;
    searchShare: number;
  };
  previous: {
    pageviews: number;
    visitors: number;
    sessions: number;
    avgDurationMs: number;
    bounceRate: number;
    submissions: number | null;
  };
  series: { key: string; label: string; pageviews: number; visitors: number }[];
  pages: { path: string; views: number; visitors: number; entries: number; avgDurationMs: number }[];
  entryPages: Count[];
  sources: Count[];
  referrers: Count[];
  campaigns: Count[];
  searches: Count[];
  devices: Count[];
  browsers: Count[];
  os: Count[];
  countries: Count[];
  cities: Count[];
  notFound: Count[];
  hours: { hour: number; count: number }[];
  funnel: Count[];
  recent: {
    id: string;
    at: string;
    path: string;
    source: string | null;
    device: string | null;
    browser: string | null;
    country: string | null;
    city: string | null;
    entry: boolean;
    notFound: boolean;
  }[];
};

type Range = "today" | "7d" | "30d" | "90d";

const RANGES: { value: Range; label: string }[] = [
  { value: "today", label: "Hari ini" },
  { value: "7d", label: "7 hari" },
  { value: "30d", label: "30 hari" },
  { value: "90d", label: "90 hari" },
];

const RANGE_TEXT: Record<Range, string> = {
  today: "hari ini",
  "7d": "7 hari terakhir",
  "30d": "30 hari terakhir",
  "90d": "90 hari terakhir",
};

/* ------------------------------- Format ----------------------------------- */

const percent = (value: number) => `${Math.round(value * 100)}%`;

function duration(ms: number) {
  if (!ms) return "–";
  const seconds = Math.round(ms / 1000);
  if (seconds < 60) return `${seconds} dtk`;
  const minutes = Math.floor(seconds / 60);
  return `${minutes}m ${String(seconds % 60).padStart(2, "0")}d`;
}

// Nama halaman yang mudah dibaca di samping alamatnya.
function pageName(path: string) {
  if (path === "/") return "Beranda";
  if (path.startsWith("/catalog")) return "Katalog";
  if (path.startsWith("/gadget/")) return "Detail HP";
  if (path.startsWith("/survey")) return "Kondisi HP";
  if (path.startsWith("/sell")) return "Data diri";
  if (path.startsWith("/masuk")) return "Masuk";
  if (path.startsWith("/daftar")) return "Daftar";
  if (path.startsWith("/transaksi")) return "Transaksi saya";
  return "";
}

const COUNTRY_NAMES: Record<string, string> = { ID: "Indonesia", SG: "Singapura", MY: "Malaysia", US: "Amerika Serikat" };
const DEVICE_ICON: Record<string, LucideIcon> = { mobile: Smartphone, tablet: Tablet, desktop: Laptop };
const DEVICE_NAME: Record<string, string> = { mobile: "HP", tablet: "Tablet", desktop: "Komputer" };

/* ------------------------------ Komponen kecil ---------------------------- */

function Metric({
  label,
  value,
  delta,
  note,
  loading,
}: {
  label: string;
  value: string;
  delta?: React.ReactNode;
  note?: string;
  loading: boolean;
}) {
  return (
    <div className="bg-adm-surface p-4 sm:p-5">
      <p className="text-[13px] font-medium text-adm-fg-2">{label}</p>
      {loading ? (
        <>
          <Skeleton className="mt-2.5 h-7 w-20" />
          <Skeleton className="mt-2.5 h-4 w-28" />
        </>
      ) : (
        <>
          <p className="mt-1.5 text-2xl font-semibold tracking-tight text-adm-fg">{value}</p>
          <div className="mt-2 flex min-h-5 flex-wrap items-center gap-1.5 text-xs text-adm-fg-3">
            {delta}
            {note && <span className="truncate">{note}</span>}
          </div>
        </>
      )}
    </div>
  );
}

function ListCard({
  title,
  description,
  icon,
  children,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={className}>
      <CardHeader title={title} description={description} icon={icon} />
      <div className="p-3 sm:p-4">{children}</div>
    </Card>
  );
}

/* --------------------------------- Panel ---------------------------------- */

export function TrafficPanel({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [range, setRange] = useState<Range>("7d");
  const [includeLocal, setIncludeLocal] = useState(false);
  const [view, setView] = useState<"chart" | "table">("chart");
  const [data, setData] = useState<Analytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [updatedAt, setUpdatedAt] = useState<Date | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await request<Analytics>(`/api/admin/analytics?range=${range}&local=${includeLocal ? 1 : 0}`);
      setData(result);
      setError("");
      setUpdatedAt(new Date());
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Gagal memuat data traffic.");
    } finally {
      setLoading(false);
    }
  }, [range, includeLocal, onUnauthorized]);

  // Muat saat filter berubah, lalu perbarui otomatis tiap 60 detik.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- memuat data dari server
    load();
    const timer = window.setInterval(load, 60_000);
    return () => window.clearInterval(timer);
  }, [load]);

  if (data?.setupRequired) {
    return (
      <Card>
        <EmptyState
          icon={TrendingUp}
          title="Aktifkan statistik traffic"
          description={
            <>
              Tabel penyimpan kunjungan belum ada. Buka Supabase &gt; SQL Editor, tempel isi file{" "}
              <code className="rounded bg-adm-hover px-1.5 py-0.5 text-xs">supabase/analytics.sql</code>, lalu klik Run.
            </>
          }
          action={
            <button type="button" onClick={load} className={buttonClass("primary")}>
              <RefreshCw className="size-4" /> Cek lagi
            </button>
          }
        />
      </Card>
    );
  }

  const t = data?.totals;
  const p = data?.previous;
  const first = !data;
  const funnelTop = data?.funnel[0]?.count || 0;
  const hours = data?.hours ?? Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
  const peak = hours.reduce((best, h) => (h.count > best.count ? h : best), hours[0]);

  return (
    <div className="space-y-6">
      {/* Filter: satu baris di atas semua isi */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Segmented label="Rentang waktu" value={range} onChange={setRange} options={RANGES} />
          <label className="inline-flex cursor-pointer select-none items-center gap-2 text-[13px] text-adm-fg-2">
            <input
              type="checkbox"
              checked={includeLocal}
              onChange={(event) => setIncludeLocal(event.target.checked)}
              className="size-4 rounded border-adm-line-strong accent-[var(--adm-accent)]"
            />
            Sertakan kunjungan uji (localhost)
          </label>
        </div>
        <button type="button" onClick={load} disabled={loading} className={buttonClass("secondary", "sm")}>
          <RefreshCw className={cx("size-3.5", loading && "animate-spin")} />
          {updatedAt
            ? `Diperbarui ${updatedAt.toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}`
            : "Muat ulang"}
        </button>
      </div>

      {error && <Alert tone="danger">{error}</Alert>}

      <div className={cx("space-y-6 transition-opacity", loading && data && "opacity-60")}>
        {/* Angka utama vs periode sebelumnya */}
        <Card className="grid grid-cols-2 gap-px overflow-hidden bg-adm-line md:grid-cols-3 xl:grid-cols-6">
          <Metric
            loading={first}
            label="Pengunjung"
            value={formatNumber(t?.visitors ?? 0)}
            delta={t && p && <Delta now={t.visitors} before={p.visitors} />}
            note="unik per hari"
          />
          <Metric
            loading={first}
            label="Kunjungan halaman"
            value={formatNumber(t?.pageviews ?? 0)}
            delta={t && p && <Delta now={t.pageviews} before={p.pageviews} />}
            note={t ? `${t.viewsPerSession.toFixed(1)} per sesi` : undefined}
          />
          <Metric
            loading={first}
            label="Sesi"
            value={formatNumber(t?.sessions ?? 0)}
            delta={t && p && <Delta now={t.sessions} before={p.sessions} />}
            note="sekali buka website"
          />
          <Metric
            loading={first}
            label="Lama di halaman"
            value={duration(t?.avgDurationMs ?? 0)}
            delta={t && p && <Delta now={t.avgDurationMs} before={p.avgDurationMs} />}
            note="rata-rata"
          />
          <Metric
            loading={first}
            label="Langsung pergi"
            value={percent(t?.bounceRate ?? 0)}
            delta={t && p && <Delta now={t.bounceRate} before={p.bounceRate} invert />}
            note="sesi 1 halaman"
          />
          <Metric
            loading={first}
            label="Pengajuan"
            value={t?.submissions === null || t?.submissions === undefined ? "–" : formatNumber(t.submissions)}
            delta={t && p && t.submissions !== null && <Delta now={t.submissions} before={p.submissions} />}
            note={t?.conversionRate !== null && t?.conversionRate !== undefined ? `konversi ${percent(t.conversionRate)}` : undefined}
          />
        </Card>

        {/* Grafik utama */}
        <Card>
          <CardHeader
            title={range === "today" ? "Kunjungan per jam hari ini" : "Kunjungan per hari"}
            description={`Pengunjung unik dan halaman yang dibuka, ${RANGE_TEXT[range]}. Arahkan kursor ke grafik untuk melihat angkanya.`}
            actions={
              <Segmented
                label="Tampilan"
                value={view}
                onChange={setView}
                options={[
                  { value: "chart", label: "Grafik" },
                  { value: "table", label: "Tabel" },
                ]}
              />
            }
          />
          {!data ? (
            <div className="p-5">
              <Skeleton className="h-[260px] w-full" />
            </div>
          ) : view === "chart" ? (
            <div className="p-5">
              <LineChart
                ariaLabel={`Grafik kunjungan ${RANGE_TEXT[range]}: ${data.totals.visitors} pengunjung, ${data.totals.pageviews} kunjungan halaman.`}
                height={240}
                labels={data.series.map((point) => point.label)}
                series={[
                  { id: "visitors", label: "Pengunjung", color: "var(--adm-s1)", values: data.series.map((point) => point.visitors), area: true },
                  { id: "pageviews", label: "Kunjungan halaman", color: "var(--adm-s2)", values: data.series.map((point) => point.pageviews) },
                ]}
              />
            </div>
          ) : (
            <div className="max-h-[340px] overflow-auto">
              <table className={tableClass}>
                <thead className={cx(theadClass, "sticky top-0")}>
                  <tr>
                    <th className={thClass}>{range === "today" ? "Jam" : "Tanggal"}</th>
                    <th className={cx(thClass, "text-right")}>Pengunjung</th>
                    <th className={cx(thClass, "text-right")}>Kunjungan halaman</th>
                  </tr>
                </thead>
                <tbody>
                  {data.series.map((point) => (
                    <tr key={point.key} className={trClass}>
                      <td className={cx(tdClass, "py-2 text-adm-fg")}>{point.label}</td>
                      <td className={cx(tdClass, "py-2 text-right tabular-nums")}>{formatNumber(point.visitors)}</td>
                      <td className={cx(tdClass, "py-2 text-right tabular-nums")}>{formatNumber(point.pageviews)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Halaman paling dilihat */}
          <Card className="xl:col-span-2">
            <CardHeader
              title="Halaman paling dilihat"
              description="Halaman yang lama dibuka dan sering jadi pintu masuk paling layak dioptimasi SEO-nya."
            />
            {!data ? (
              <div className="space-y-2 p-5">
                {Array.from({ length: 5 }, (_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : data.pages.length === 0 ? (
              <EmptyState icon={Compass} title="Belum ada kunjungan" description="Belum ada halaman yang dibuka di periode ini." />
            ) : (
              <div className="overflow-x-auto">
                <table className={cx(tableClass, "min-w-[560px]")}>
                  <thead className={theadClass}>
                    <tr>
                      <th className={thClass}>Halaman</th>
                      <th className={cx(thClass, "text-right")}>Dilihat</th>
                      <th className={cx(thClass, "text-right")}>Pengunjung</th>
                      <th className={cx(thClass, "text-right")}>Pintu masuk</th>
                      <th className={cx(thClass, "text-right")}>Lama</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.pages.map((page) => (
                      <tr key={page.path} className={trClass}>
                        <td className={cx(tdClass, "max-w-[300px] py-2.5")}>
                          <a
                            href={page.path}
                            target="_blank"
                            rel="noreferrer"
                            className="group inline-flex max-w-full items-center gap-1.5 font-medium text-adm-fg hover:text-adm-accent-fg"
                          >
                            <span className="truncate">{page.path}</span>
                            <ExternalLink className="size-3 shrink-0 opacity-0 transition-opacity group-hover:opacity-100" />
                          </a>
                          {pageName(page.path) && <span className="block text-xs text-adm-fg-3">{pageName(page.path)}</span>}
                        </td>
                        <td className={cx(tdClass, "py-2.5 text-right font-medium tabular-nums text-adm-fg")}>{formatNumber(page.views)}</td>
                        <td className={cx(tdClass, "py-2.5 text-right tabular-nums text-adm-fg-2")}>{formatNumber(page.visitors)}</td>
                        <td className={cx(tdClass, "py-2.5 text-right tabular-nums text-adm-fg-2")}>{formatNumber(page.entries)}</td>
                        <td className={cx(tdClass, "py-2.5 text-right tabular-nums text-adm-fg-2")}>{duration(page.avgDurationMs)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <ListCard
            title="Sumber pengunjung"
            icon={Compass}
            description={
              data ? (
                <>
                  <span className="font-semibold text-adm-fg">{percent(data.totals.searchShare)}</span> sesi datang dari mesin pencari.
                </>
              ) : (
                "Dari mana pengunjung datang."
              )
            }
          >
            <BarList items={data?.sources ?? []} empty="Belum ada data." />
          </ListCard>
        </div>

        <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
          {/* Corong penjualan */}
          <Card className="xl:col-span-2">
            <CardHeader
              title="Corong penjualan"
              icon={Filter}
              description="Berapa sesi yang sampai ke tiap langkah. Penurunan terbesar menunjukkan langkah yang perlu dipermudah."
            />
            <div className="space-y-2.5 p-5">
              {!data &&
                Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-7 w-full" />)}
              {(data?.funnel ?? []).map((step, index, all) => {
                const width = funnelTop ? (step.count / funnelTop) * 100 : 0;
                const prevCount = index > 0 ? all[index - 1].count : 0;
                const drop = index > 0 && prevCount > 0 ? 1 - step.count / prevCount : null;
                return (
                  <div
                    key={step.label}
                    className="grid grid-cols-[112px_minmax(0,1fr)_76px] items-center gap-3 text-[13px] sm:grid-cols-[150px_minmax(0,1fr)_120px]"
                  >
                    <span className="truncate text-adm-fg-2">
                      <span className="mr-1.5 text-xs tabular-nums text-adm-fg-3">{index + 1}</span>
                      {step.label}
                    </span>
                    <div className="h-7 rounded-md bg-adm-hover">
                      <div
                        className="h-full rounded-md bg-adm-s1 transition-[width] duration-700"
                        style={{ width: `${step.count ? Math.max(width, 1.5) : 0}%` }}
                      />
                    </div>
                    <span className="flex items-baseline justify-end gap-2 tabular-nums">
                      <span className="font-medium text-adm-fg">{formatNumber(step.count)}</span>
                      <span className="hidden w-10 text-right text-xs text-adm-fg-3 sm:inline">
                        {index === 0 ? "100%" : funnelTop ? percent(step.count / funnelTop) : "–"}
                      </span>
                      <span className={cx("w-10 text-right text-xs", drop && drop > 0 ? "text-adm-bad" : "text-adm-fg-3")}>
                        {drop !== null && drop > 0 ? `−${percent(drop)}` : ""}
                      </span>
                    </span>
                  </div>
                );
              })}
            </div>
          </Card>

          <ListCard
            title="Dicari di website"
            icon={Search}
            description="Kata yang diketik di kolom cari. Ide kata kunci SEO dan model yang perlu ditambah."
          >
            <BarList items={data?.searches ?? []} empty="Belum ada pencarian." />
          </ListCard>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <ListCard title="Halaman masuk" description="Halaman pertama yang dibuka, mis. dari hasil Google.">
            <BarList items={data?.entryPages ?? []} empty="Belum ada data." />
          </ListCard>
          <ListCard title="Situs asal" icon={Link2} description="Website lain yang mengarahkan pengunjung ke Qira Store.">
            <BarList items={data?.referrers ?? []} empty="Semua pengunjung datang langsung." />
          </ListCard>
          <ListCard
            title="Kampanye (UTM)"
            icon={Megaphone}
            description={
              <>
                Tambahkan <code className="rounded bg-adm-hover px-1 text-xs">?utm_source=instagram&amp;utm_campaign=promo</code> di link
                iklan atau bio.
              </>
            }
          >
            <BarList items={data?.campaigns ?? []} empty="Belum ada kampanye." />
          </ListCard>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-4">
          <ListCard title="Perangkat">
            <BarList
              items={data?.devices ?? []}
              empty="Belum ada data."
              format={(label) => DEVICE_NAME[label] ?? label}
              icon={(label) => {
                const Icon = DEVICE_ICON[label] ?? Laptop;
                return <Icon className="size-3.5 shrink-0 text-adm-fg-3" />;
              }}
            />
            {data && data.os.length > 0 && (
              <div className="mt-4 border-t border-adm-line pt-3">
                <p className="mb-1.5 px-2.5 text-xs font-medium text-adm-fg-3">Sistem operasi</p>
                <BarList items={data.os} empty="–" />
              </div>
            )}
          </ListCard>

          <ListCard title="Browser">
            <BarList items={data?.browsers ?? []} empty="Belum ada data." />
          </ListCard>

          <ListCard title="Lokasi" icon={Globe} description="Terisi otomatis setelah website online.">
            <BarList items={data?.countries ?? []} empty="Belum ada data." format={(code) => COUNTRY_NAMES[code] ?? code} />
            {data && data.cities.length > 0 && (
              <div className="mt-4 border-t border-adm-line pt-3">
                <p className="mb-1.5 px-2.5 text-xs font-medium text-adm-fg-3">Kota</p>
                <BarList items={data.cities} empty="–" />
              </div>
            )}
          </ListCard>

          <Card>
            <CardHeader
              title="Jam ramai"
              description={
                peak && peak.count > 0
                  ? `Paling ramai pukul ${String(peak.hour).padStart(2, "0")}.00 WIB. Cocok untuk jadwal posting promo.`
                  : "Waktu Indonesia Barat. Cocok untuk jadwal posting promo."
              }
            />
            <div className="p-5 pt-8">
              <ColumnChart
                items={hours.map((h) => ({ key: h.hour, label: `${String(h.hour).padStart(2, "0")}.00`, value: h.count }))}
                axis={[0, 6, 12, 18, 23].map((index) => ({ index, label: String(index).padStart(2, "0") }))}
                format={(item) => (
                  <>
                    <span className="font-semibold tabular-nums">{formatNumber(item.value)}</span>
                    <span className="text-adm-fg-2"> kunjungan · {item.label}</span>
                  </>
                )}
              />
            </div>
          </Card>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ListCard
            title="Link rusak (404)"
            icon={FileWarning}
            description="Alamat yang dibuka tapi halamannya tidak ada. Perbaiki atau arahkan, karena buruk untuk SEO."
          >
            <BarList items={data?.notFound ?? []} empty="Tidak ada link rusak. Bagus!" />
          </ListCard>

          <Card>
            <CardHeader
              title="Alat SEO"
              icon={Wrench}
              description="Untuk kata kunci Google dan posisi di hasil pencarian, gunakan Google Search Console."
            />
            <ul className="divide-y divide-adm-line">
              {[
                { href: "/sitemap.xml", label: "Sitemap", note: "Daftar halaman untuk Google", tag: "sitemap.xml" },
                { href: "/robots.txt", label: "Aturan robot", note: "Halaman yang boleh dirayapi", tag: "robots.txt" },
                { href: "https://search.google.com/search-console", label: "Google Search Console", note: "Kata kunci & posisi", tag: "Google" },
                { href: "https://pagespeed.web.dev/", label: "PageSpeed Insights", note: "Kecepatan halaman", tag: "Google" },
              ].map((tool) => (
                <li key={tool.href}>
                  <a
                    href={tool.href}
                    target="_blank"
                    rel="noreferrer"
                    className="group flex items-center justify-between gap-3 px-5 py-3 transition-colors hover:bg-adm-subtle"
                  >
                    <span className="min-w-0">
                      <span className="block text-[13px] font-medium text-adm-fg">{tool.label}</span>
                      <span className="block text-xs text-adm-fg-2">{tool.note}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-2">
                      <Badge dot={false}>{tool.tag}</Badge>
                      <ExternalLink className="size-3.5 text-adm-fg-3 transition-colors group-hover:text-adm-fg" />
                    </span>
                  </a>
                </li>
              ))}
            </ul>
          </Card>
        </div>

        {/* Kunjungan terbaru */}
        <Card>
          <CardHeader title="Kunjungan terbaru" description="25 halaman terakhir yang dibuka. Diperbarui otomatis tiap menit." />
          {!data ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-8 w-full" />
              ))}
            </div>
          ) : data.recent.length === 0 ? (
            <EmptyState icon={Compass} title="Belum ada kunjungan" />
          ) : (
            <div className="overflow-x-auto">
              <table className={cx(tableClass, "min-w-[680px]")}>
                <thead className={theadClass}>
                  <tr>
                    <th className={thClass}>Waktu</th>
                    <th className={thClass}>Halaman</th>
                    <th className={thClass}>Sumber</th>
                    <th className={thClass}>Perangkat</th>
                    <th className={thClass}>Lokasi</th>
                  </tr>
                </thead>
                <tbody>
                  {data.recent.map((visit) => (
                    <tr key={visit.id} className={trClass}>
                      <td className={cx(tdClass, "whitespace-nowrap py-2.5 text-adm-fg-2")}>{timeAgo(visit.at)}</td>
                      <td className={cx(tdClass, "max-w-[280px] py-2.5")}>
                        <span className="flex items-center gap-2">
                          <span className="truncate font-medium text-adm-fg">{visit.path}</span>
                          {visit.entry && <Badge tone="info" dot={false}>masuk</Badge>}
                          {visit.notFound && <Badge tone="danger" dot={false}>404</Badge>}
                        </span>
                      </td>
                      <td className={cx(tdClass, "py-2.5 text-adm-fg-2")}>{visit.source ?? "Langsung"}</td>
                      <td className={cx(tdClass, "py-2.5 text-adm-fg-2")}>
                        {DEVICE_NAME[visit.device ?? ""] ?? visit.device ?? "–"}
                        {visit.browser && <span className="text-adm-fg-3"> · {visit.browser}</span>}
                      </td>
                      <td className={cx(tdClass, "py-2.5 text-adm-fg-2")}>
                        {visit.city ? `${visit.city}, ` : ""}
                        {visit.country ? COUNTRY_NAMES[visit.country] ?? visit.country : "–"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
