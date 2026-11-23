"use client";

import { useEffect, useState } from "react";
import {
  ChartLine,
  ChevronRight,
  CircleCheck,
  Clock,
  Database,
  FileWarning,
  ImageOff,
  Inbox,
  Layers,
  Smartphone,
  TrendingUp,
  Users,
  type LucideIcon,
} from "lucide-react";
import { groupDeductionRules, type DeductionRule } from "@/lib/price-calculator";
import {
  ApiError,
  STATUS_OPTIONS,
  formatCompactRupiah,
  formatNumber,
  formatRupiah,
  request,
  statusInfo,
  timeAgo,
  type AdminTab,
  type Gadget,
  type SellRequest,
  type Tone,
} from "./shared";
import {
  Badge,
  Card,
  CardHeader,
  Delta,
  EmptyState,
  Skeleton,
  TONE_DOT,
  buttonClass,
  cx,
  tableClass,
  tdClass,
  thClass,
  theadClass,
  trClass,
} from "./ui";
import { BarList, LineChart, SegmentBar, Sparkline } from "./charts";

type TrafficSummary = {
  setupRequired?: boolean;
  totals: { visitors: number; pageviews: number; sessions: number };
  previous: { visitors: number; pageviews: number };
  series: { key: string; label: string; pageviews: number; visitors: number }[];
  notFound: { label: string; count: number }[];
};

type OverviewProps = {
  onUnauthorized: () => void;
  onNavigate: (tab: AdminTab) => void;
};

const DAY = 24 * 60 * 60 * 1000;

// Sel KPI dalam satu kartu bergaris pemisah.
const KPI_BORDER = [
  "border-b sm:border-r xl:border-b-0",
  "border-b xl:border-b-0 xl:border-r",
  "border-b sm:border-b-0 sm:border-r",
  "",
];

function Kpi({
  index,
  label,
  Icon,
  value,
  loading,
  footer,
  trend,
}: {
  index: number;
  label: string;
  Icon: LucideIcon;
  value: string;
  loading: boolean;
  footer?: React.ReactNode;
  trend?: React.ReactNode;
}) {
  return (
    <div className={cx("border-adm-line p-5", KPI_BORDER[index])}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-adm-fg-2">{label}</p>
        <Icon className="size-4 text-adm-fg-3" />
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-7 w-24" />
          <Skeleton className="mt-3 h-4 w-36" />
        </>
      ) : (
        <>
          <div className="mt-2 flex min-h-8 items-end justify-between gap-3">
            <p className="text-[26px] font-semibold leading-none tracking-tight text-adm-fg">{value}</p>
            {trend}
          </div>
          <div className="mt-3 flex min-h-5 flex-wrap items-center gap-2 text-xs text-adm-fg-2">{footer}</div>
        </>
      )}
    </div>
  );
}

type Task = { tone: Tone; Icon: LucideIcon; title: string; note: string; tab: AdminTab };

export function OverviewPanel({ onUnauthorized, onNavigate }: OverviewProps) {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<SellRequest[] | null>(null);
  const [gadgets, setGadgets] = useState<Gadget[] | null>(null);
  const [rules, setRules] = useState<DeductionRule[] | null>(null);
  const [traffic, setTraffic] = useState<TrafficSummary | null>(null);

  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([
      request<{ requests: SellRequest[] }>("/api/admin/sell-requests"),
      request<{ gadgets: Gadget[] }>("/api/admin/gadgets"),
      request<{ rules: DeductionRule[] }>("/api/admin/deduction-rules"),
      request<TrafficSummary>("/api/admin/analytics?range=7d"),
    ]).then(([requestsResult, gadgetsResult, rulesResult, trafficResult]) => {
      if (cancelled) return;

      const expired = [requestsResult, gadgetsResult, rulesResult, trafficResult].some(
        (result) => result.status === "rejected" && result.reason instanceof ApiError && result.reason.status === 401
      );

      if (expired) {
        onUnauthorized();
        return;
      }

      setRequests(requestsResult.status === "fulfilled" ? requestsResult.value.requests : null);
      setGadgets(gadgetsResult.status === "fulfilled" ? gadgetsResult.value.gadgets : null);
      setRules(rulesResult.status === "fulfilled" ? rulesResult.value.rules : null);
      setTraffic(trafficResult.status === "fulfilled" ? trafficResult.value : null);
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [onUnauthorized]);

  /* ------------------------------ Hitungan ------------------------------- */

  const list = requests ?? [];
  const countOf = (status: string) => list.filter((item) => item.status === status).length;
  const total = list.length;
  const pendingCount = countOf("pending");
  const pendingValue = list
    .filter((item) => item.status === "pending")
    .reduce((sum, item) => sum + (item.estimated_price || 0), 0);

  // Pengajuan 7 hari terakhir vs 7 hari sebelumnya. Waktu dibaca sekali saat
  // data tiba (bukan tiap render) supaya tampilan stabil.
  const [now] = useState(() => Date.now());
  const createdIn = (from: number, to: number) =>
    list.filter((item) => {
      const time = Date.parse(item.created_at ?? "");
      return time >= now - from && time < now - to;
    }).length;
  const last7 = createdIn(7 * DAY, -DAY);
  const prev7 = createdIn(14 * DAY, 7 * DAY);

  const activeGadgets = gadgets?.filter((item) => item.is_active).length ?? 0;
  const activeRules = rules?.filter((item) => item.is_active).length ?? 0;
  const groupCount = rules ? groupDeductionRules(rules).length : 0;

  const trafficReady = traffic && !traffic.setupRequired && traffic.totals;

  const tasks: Task[] = [];
  if (pendingCount > 0)
    tasks.push({
      tone: "warning",
      Icon: Clock,
      title: `${pendingCount} pengajuan menunggu dihubungi`,
      note: `Nilai estimasi ${formatCompactRupiah(pendingValue)}`,
      tab: "requests",
    });
  const noPhoto = gadgets?.filter((item) => item.is_active && !item.image_url).length ?? 0;
  if (noPhoto > 0)
    tasks.push({
      tone: "info",
      Icon: ImageOff,
      title: `${noPhoto} model aktif belum punya foto`,
      note: "Foto membuat katalog lebih meyakinkan",
      tab: "gadgets",
    });
  const inactive = (gadgets?.length ?? 0) - activeGadgets;
  if (inactive > 0)
    tasks.push({
      tone: "neutral",
      Icon: Smartphone,
      title: `${inactive} model sedang nonaktif`,
      note: "Tidak tampil di katalog pelanggan",
      tab: "gadgets",
    });
  if (!loading && rules === null)
    tasks.push({
      tone: "danger",
      Icon: Database,
      title: "Aturan potongan belum bisa dimuat",
      note: "Periksa tabel deduction_rules di Supabase",
      tab: "rules",
    });
  if (trafficReady && traffic.notFound.length > 0)
    tasks.push({
      tone: "danger",
      Icon: FileWarning,
      title: `${traffic.notFound.length} link rusak (404) minggu ini`,
      note: "Perbaiki agar tidak merugikan SEO",
      tab: "traffic",
    });
  if (traffic?.setupRequired)
    tasks.push({
      tone: "neutral",
      Icon: ChartLine,
      title: "Statistik traffic belum aktif",
      note: "Jalankan supabase/analytics.sql",
      tab: "traffic",
    });

  const recent = list.slice(0, 6);

  const modelCounts = new Map<string, number>();
  for (const item of list) {
    const name = `${item.brand} ${item.model}`;
    modelCounts.set(name, (modelCounts.get(name) ?? 0) + 1);
  }
  const topModels = Array.from(modelCounts, ([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);

  return (
    <div className="space-y-6">
      {/* KPI */}
      <Card className="grid sm:grid-cols-2 xl:grid-cols-4">
        <Kpi
          index={0}
          label="Pengajuan masuk"
          Icon={Inbox}
          loading={loading}
          value={requests ? formatNumber(total) : "–"}
          footer={
            requests ? (
              <>
                <Delta now={last7} before={prev7} />
                <span>{formatNumber(last7)} dalam 7 hari terakhir</span>
              </>
            ) : (
              "Data tidak tersedia"
            )
          }
        />
        <Kpi
          index={1}
          label="Menunggu tindak lanjut"
          Icon={Clock}
          loading={loading}
          value={requests ? formatNumber(pendingCount) : "–"}
          footer={
            requests ? (
              pendingCount > 0 ? (
                <>
                  <Badge tone="warning">Perlu dihubungi</Badge>
                  <span>{formatCompactRupiah(pendingValue)}</span>
                </>
              ) : (
                <Badge tone="success">Semua beres</Badge>
              )
            ) : (
              "Data tidak tersedia"
            )
          }
        />
        <Kpi
          index={2}
          label="Pengunjung 7 hari"
          Icon={Users}
          loading={loading}
          value={trafficReady ? formatNumber(traffic.totals.visitors) : "–"}
          trend={trafficReady ? <Sparkline values={traffic.series.map((point) => point.visitors)} /> : undefined}
          footer={
            trafficReady ? (
              <>
                <Delta now={traffic.totals.visitors} before={traffic.previous.visitors} />
                <span>vs 7 hari sebelumnya</span>
              </>
            ) : (
              "Statistik belum aktif"
            )
          }
        />
        <Kpi
          index={3}
          label="Model aktif di katalog"
          Icon={Layers}
          loading={loading}
          value={gadgets ? formatNumber(activeGadgets) : "–"}
          footer={
            gadgets ? (
              <span>
                dari {formatNumber(gadgets.length)} model · {formatNumber(activeRules)} aturan potongan
              </span>
            ) : (
              "Data tidak tersedia"
            )
          }
        />
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Pengajuan terbaru */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Pengajuan terbaru"
            description="Enam pengajuan jual terakhir dari pelanggan."
            actions={
              <button type="button" onClick={() => onNavigate("requests")} className={buttonClass("ghost", "sm")}>
                Lihat semua <ChevronRight className="size-3.5" />
              </button>
            }
          />
          {loading ? (
            <div className="space-y-3 p-5">
              {Array.from({ length: 5 }, (_, i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : recent.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title={requests ? "Belum ada pengajuan" : "Data pengajuan tidak dapat dimuat"}
              description={requests ? "Pengajuan dari halaman jual akan muncul di sini." : "Coba muat ulang halaman."}
            />
          ) : (
            <div className="overflow-x-auto">
              <table className={cx(tableClass, "min-w-[640px]")}>
                <thead className={theadClass}>
                  <tr>
                    <th className={thClass}>Pelanggan</th>
                    <th className={thClass}>Gadget</th>
                    <th className={cx(thClass, "text-right")}>Estimasi</th>
                    <th className={thClass}>Status</th>
                    <th className={cx(thClass, "text-right")}>Masuk</th>
                  </tr>
                </thead>
                <tbody>
                  {recent.map((item) => {
                    const status = statusInfo(item.status);
                    return (
                      <tr key={item.reference} onClick={() => onNavigate("requests")} className={cx(trClass, "cursor-pointer")}>
                        <td className={tdClass}>
                          <p className="font-medium text-adm-fg">{item.customer_name}</p>
                          <p className="font-mono text-xs text-adm-fg-3">{item.reference}</p>
                        </td>
                        <td className={tdClass}>
                          <p className="text-adm-fg">
                            {item.brand} {item.model}
                          </p>
                          <p className="text-xs text-adm-fg-3">{item.storage}</p>
                        </td>
                        <td className={cx(tdClass, "text-right font-medium tabular-nums text-adm-fg")}>
                          {formatRupiah(item.estimated_price)}
                        </td>
                        <td className={tdClass}>
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </td>
                        <td className={cx(tdClass, "whitespace-nowrap text-right text-xs text-adm-fg-2")}>
                          {timeAgo(item.created_at)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        <div className="space-y-6">
          {/* Perlu perhatian */}
          <Card>
            <CardHeader title="Perlu perhatian" description="Hal yang sebaiknya ditangani hari ini." />
            {loading ? (
              <div className="space-y-3 p-5">
                <Skeleton className="h-10 w-full" />
                <Skeleton className="h-10 w-full" />
              </div>
            ) : tasks.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-5">
                <span className="grid size-9 shrink-0 place-content-center rounded-full bg-adm-ok-soft text-adm-ok">
                  <CircleCheck className="size-[18px]" />
                </span>
                <div>
                  <p className="text-[13px] font-medium text-adm-fg">Semua beres</p>
                  <p className="text-xs text-adm-fg-2">Tidak ada yang perlu ditindaklanjuti.</p>
                </div>
              </div>
            ) : (
              <ul className="divide-y divide-adm-line">
                {tasks.map((task) => (
                  <li key={task.title}>
                    <button
                      type="button"
                      onClick={() => onNavigate(task.tab)}
                      className="group flex w-full items-center gap-3 px-5 py-3.5 text-left transition-colors hover:bg-adm-subtle"
                    >
                      <span className={cx("size-2 shrink-0 rounded-full", TONE_DOT[task.tone])} />
                      <span className="min-w-0 flex-1">
                        <span className="block text-[13px] font-medium text-adm-fg">{task.title}</span>
                        <span className="block text-xs text-adm-fg-2">{task.note}</span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-adm-fg-3 transition-transform group-hover:translate-x-0.5" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Status pengajuan */}
          <Card>
            <CardHeader title="Status pengajuan" description={`${formatNumber(total)} pengajuan sepanjang waktu.`} />
            <div className="p-5">
              <SegmentBar
                label="Sebaran status pengajuan"
                parts={STATUS_OPTIONS.map((option) => ({
                  key: option.value,
                  label: option.label,
                  value: countOf(option.value),
                  className: TONE_DOT[option.tone],
                }))}
              />
              <ul className="mt-4 space-y-2.5">
                {STATUS_OPTIONS.map((option) => {
                  const count = countOf(option.value);
                  return (
                    <li key={option.value} className="flex items-center gap-2.5 text-[13px]">
                      <span className={cx("size-2 rounded-full", TONE_DOT[option.tone])} />
                      <span className="flex-1 text-adm-fg-2">{option.label}</span>
                      <span className="font-medium tabular-nums text-adm-fg">{formatNumber(count)}</span>
                      <span className="w-10 text-right text-xs tabular-nums text-adm-fg-3">
                        {total ? `${Math.round((count / total) * 100)}%` : "–"}
                      </span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Traffic singkat */}
        <Card className="lg:col-span-2">
          <CardHeader
            title="Pengunjung 7 hari terakhir"
            description="Pengunjung unik dan halaman yang dibuka per hari."
            actions={
              <button type="button" onClick={() => onNavigate("traffic")} className={buttonClass("ghost", "sm")}>
                Buka Traffic & SEO <ChevronRight className="size-3.5" />
              </button>
            }
          />
          <div className="p-5">
            {loading ? (
              <Skeleton className="h-[220px] w-full" />
            ) : trafficReady ? (
              <LineChart
                ariaLabel={`Grafik pengunjung 7 hari: total ${traffic.totals.visitors} pengunjung dan ${traffic.totals.pageviews} kunjungan halaman.`}
                height={200}
                labels={traffic.series.map((point) => point.label)}
                series={[
                  { id: "visitors", label: "Pengunjung", color: "var(--adm-s1)", values: traffic.series.map((p) => p.visitors), area: true },
                  { id: "pageviews", label: "Kunjungan halaman", color: "var(--adm-s2)", values: traffic.series.map((p) => p.pageviews) },
                ]}
              />
            ) : (
              <EmptyState
                icon={TrendingUp}
                title="Statistik traffic belum tersedia"
                description="Setelah tabel page_views aktif, grafik pengunjung muncul di sini."
              />
            )}
          </div>
        </Card>

        {/* Model terpopuler */}
        <Card>
          <CardHeader title="Model paling sering diajukan" description="Berdasarkan semua pengajuan." />
          <div className="p-4">
            {loading ? (
              <div className="space-y-2">
                {Array.from({ length: 4 }, (_, i) => (
                  <Skeleton key={i} className="h-8 w-full" />
                ))}
              </div>
            ) : (
              <BarList items={topModels} empty="Belum ada data pengajuan." />
            )}
          </div>
          {!loading && rules && (
            <div className="flex items-center justify-between gap-3 border-t border-adm-line px-5 py-3 text-xs text-adm-fg-2">
              <span>
                {formatNumber(groupCount)} grup kondisi · {formatNumber(activeRules)} aturan aktif
              </span>
              <button type="button" onClick={() => onNavigate("rules")} className="font-medium text-adm-accent-fg hover:underline">
                Atur potongan
              </button>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
