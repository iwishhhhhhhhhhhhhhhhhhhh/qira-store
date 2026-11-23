"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Copy,
  Inbox,
  MapPin,
  MessageCircle,
  NotebookPen,
  Phone,
  RefreshCw,
} from "lucide-react";
import {
  ApiError,
  STATUS_OPTIONS,
  formatCompactRupiah,
  formatDate,
  formatNumber,
  formatRupiah,
  request,
  statusInfo,
  timeAgo,
  whatsappLink,
  type SellRequest,
  type Tone,
} from "./shared";
import {
  Alert,
  Card,
  EmptyState,
  SearchInput,
  Skeleton,
  TONE_DOT,
  Tabs,
  buttonClass,
  cx,
  iconButtonClass,
} from "./ui";

const PAGE_SIZE = 15;

const TONE_SELECT: Record<Tone, string> = {
  neutral: "bg-adm-hover text-adm-fg-2",
  success: "bg-adm-ok-soft text-adm-ok",
  warning: "bg-adm-warn-soft text-adm-warn",
  danger: "bg-adm-bad-soft text-adm-bad",
  info: "bg-adm-info-soft text-adm-info",
  accent: "bg-adm-accent-soft text-adm-accent-fg",
};

function StatusSelect({
  value,
  disabled,
  label,
  onChange,
}: {
  value: string;
  disabled: boolean;
  label: string;
  onChange: (value: string) => void;
}) {
  const tone = statusInfo(value).tone;
  return (
    <div className="relative inline-flex">
      <span className={cx("pointer-events-none absolute left-2.5 top-1/2 size-1.5 -translate-y-1/2 rounded-full", TONE_DOT[tone])} />
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        className={cx(
          "h-8 cursor-pointer appearance-none rounded-full pl-6 pr-7 text-xs font-medium outline-none transition-shadow",
          "focus-visible:ring-3 focus-visible:ring-adm-accent/30 disabled:cursor-wait disabled:opacity-60",
          TONE_SELECT[tone]
        )}
      >
        {STATUS_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2 top-1/2 size-3.5 -translate-y-1/2 opacity-70" />
    </div>
  );
}

/* ------------------------ Panel: Pengajuan Penjualan ---------------------- */

export function SellRequestsPanel({ onUnauthorized }: { onUnauthorized: () => void }) {
  const [requests, setRequests] = useState<SellRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const fail = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        onUnauthorized();
        return;
      }
      setError(err instanceof Error ? err.message : "Terjadi kesalahan.");
    },
    [onUnauthorized]
  );

  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    request<{ requests: SellRequest[] }>("/api/admin/sell-requests")
      .then((data) => {
        if (cancelled) return;
        setRequests(data.requests);
        setError("");
      })
      .catch((err) => {
        if (!cancelled) fail(err);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [reloadKey, fail]);

  async function changeStatus(reference: string, status: string) {
    setUpdating(reference);
    setError("");

    try {
      await request("/api/admin/sell-requests", {
        method: "PATCH",
        body: JSON.stringify({ reference, status }),
      });

      setRequests((current) => current.map((item) => (item.reference === reference ? { ...item, status } : item)));
    } catch (err) {
      fail(err);
    } finally {
      setUpdating(null);
    }
  }

  async function copyReference(reference: string) {
    try {
      await navigator.clipboard.writeText(reference);
      setCopied(reference);
      window.setTimeout(() => setCopied((current) => (current === reference ? null : current)), 1500);
    } catch {
      // Clipboard diblokir browser: abaikan.
    }
  }

  const keyword = search.trim().toLowerCase();

  const filtered = requests.filter((item) => {
    if (filter !== "all" && item.status !== filter) return false;
    if (!keyword) return true;

    return (
      item.reference.toLowerCase().includes(keyword) ||
      item.customer_name.toLowerCase().includes(keyword) ||
      item.model.toLowerCase().includes(keyword) ||
      item.brand.toLowerCase().includes(keyword) ||
      item.whatsapp.toLowerCase().includes(keyword)
    );
  });

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount - 1);
  const shown = filtered.slice(currentPage * PAGE_SIZE, currentPage * PAGE_SIZE + PAGE_SIZE);
  const shownValue = filtered.reduce((sum, item) => sum + (item.estimated_price || 0), 0);

  const countOf = (status: string) => requests.filter((item) => item.status === status).length;

  return (
    <div className="space-y-6">
      {error && (
        <Alert tone="danger" onClose={() => setError("")}>
          {error}
        </Alert>
      )}

      <Card>
        {/* Tab status */}
        <div className="border-b border-adm-line px-5 pt-3">
          <Tabs
            label="Filter status pengajuan"
            value={filter}
            onChange={(value) => {
              setFilter(value);
              setPage(0);
            }}
            options={[
              { value: "all", label: "Semua", count: requests.length },
              ...STATUS_OPTIONS.map((option) => ({ value: option.value, label: option.label, count: countOf(option.value) })),
            ]}
          />
        </div>

        {/* Pencarian */}
        <div className="flex flex-col gap-3 border-b border-adm-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput
            value={search}
            onChange={(value) => {
              setSearch(value);
              setPage(0);
            }}
            placeholder="Cari referensi, nama, WhatsApp, atau model"
            className="sm:w-96"
          />
          <div className="flex items-center gap-3">
            {!loading && filtered.length > 0 && (
              <span className="text-xs text-adm-fg-3">
                Total estimasi <span className="font-medium text-adm-fg">{formatCompactRupiah(shownValue)}</span>
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setLoading(true);
                setReloadKey((key) => key + 1);
              }}
              disabled={loading}
              className={buttonClass("secondary", "sm")}
            >
              <RefreshCw className={cx("size-3.5", loading && "animate-spin")} /> Muat ulang
            </button>
          </div>
        </div>

        {/* Kepala kolom (layar lebar) */}
        {!loading && shown.length > 0 && (
          <div className="hidden grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_140px_150px_32px] gap-4 border-b border-adm-line bg-adm-subtle px-5 py-2 text-xs font-medium text-adm-fg-3 md:grid">
            <span>Pelanggan</span>
            <span>Gadget</span>
            <span className="text-right">Estimasi</span>
            <span>Status</span>
            <span />
          </div>
        )}

        {/* Daftar pengajuan */}
        {loading ? (
          <div className="space-y-3 p-5">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title={requests.length === 0 ? "Belum ada pengajuan penjualan" : "Tidak ada pengajuan yang cocok"}
            description={
              requests.length === 0
                ? "Pengajuan dari halaman jual akan muncul di sini."
                : "Coba kata kunci lain atau pilih status lain."
            }
          />
        ) : (
          <ul className="divide-y divide-adm-line">
            {shown.map((item) => {
              const open = expanded === item.reference;
              const message = `Halo ${item.customer_name}, kami dari Qira Store terkait pengajuan jual ${item.brand} ${item.model} (${item.reference}).`;

              return (
                <li key={item.reference} className={cx("transition-colors", open ? "bg-adm-subtle" : "hover:bg-adm-subtle/60")}>
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 px-5 py-3.5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1.2fr)_140px_150px_32px]">
                    <div className="min-w-0">
                      <p className="truncate font-medium text-adm-fg">{item.customer_name}</p>
                      <p className="truncate text-xs text-adm-fg-3">
                        <span className="font-mono">{item.reference}</span> · <span title={formatDate(item.created_at)}>{timeAgo(item.created_at)}</span>
                      </p>
                    </div>

                    <div className="order-3 col-span-2 min-w-0 md:order-none md:col-span-1">
                      <p className="truncate text-sm text-adm-fg">
                        {item.brand} {item.model}
                      </p>
                      <p className="truncate text-xs text-adm-fg-3">{item.storage}</p>
                    </div>

                    <p className="order-4 text-sm font-semibold tabular-nums text-adm-fg md:order-none md:text-right">
                      {formatRupiah(item.estimated_price)}
                    </p>

                    <div className="order-2 md:order-none">
                      <StatusSelect
                        value={item.status}
                        disabled={updating === item.reference}
                        label={`Ubah status ${item.reference}`}
                        onChange={(status) => changeStatus(item.reference, status)}
                      />
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpanded(open ? null : item.reference)}
                      aria-expanded={open}
                      aria-label={open ? "Tutup detail" : "Lihat detail"}
                      className={cx(iconButtonClass, "order-5 justify-self-end md:order-none")}
                    >
                      <ChevronDown className={cx("size-4 transition-transform", open && "rotate-180")} />
                    </button>
                  </div>

                  {open && (
                    <div className="px-5 pb-5">
                      <div className="grid gap-5 rounded-lg border border-adm-line bg-adm-surface p-4 md:grid-cols-3">
                        <div>
                          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-adm-fg-3">
                            <Phone className="size-3.5" /> WhatsApp
                          </p>
                          <p className="font-mono text-sm text-adm-fg">{item.whatsapp}</p>
                          <p className="mt-3 text-xs text-adm-fg-3">Masuk {formatDate(item.created_at) || "–"}</p>
                        </div>
                        <div>
                          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-adm-fg-3">
                            <MapPin className="size-3.5" /> Alamat
                          </p>
                          <p className="whitespace-pre-line text-sm leading-5 text-adm-fg">{item.address || "–"}</p>
                        </div>
                        <div>
                          <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-adm-fg-3">
                            <NotebookPen className="size-3.5" /> Catatan pelanggan
                          </p>
                          <p className="whitespace-pre-line text-sm leading-5 text-adm-fg">{item.notes || "Tidak ada catatan."}</p>
                        </div>

                        <div className="flex flex-wrap gap-2 border-t border-adm-line pt-4 md:col-span-3">
                          <a
                            href={whatsappLink(item.whatsapp, message)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={buttonClass("primary", "sm")}
                          >
                            <MessageCircle className="size-3.5" /> Hubungi via WhatsApp
                          </a>
                          <button type="button" onClick={() => copyReference(item.reference)} className={buttonClass("secondary", "sm")}>
                            {copied === item.reference ? <Check className="size-3.5" /> : <Copy className="size-3.5" />}
                            {copied === item.reference ? "Tersalin" : "Salin referensi"}
                          </button>
                          {item.status === "pending" && (
                            <button
                              type="button"
                              disabled={updating === item.reference}
                              onClick={() => changeStatus(item.reference, "contacted")}
                              className={buttonClass("secondary", "sm")}
                            >
                              Tandai sudah dihubungi
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        {/* Halaman */}
        {!loading && filtered.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-adm-line px-5 py-3 text-xs text-adm-fg-3">
            <span>
              Menampilkan {formatNumber(currentPage * PAGE_SIZE + 1)}–{formatNumber(currentPage * PAGE_SIZE + shown.length)} dari{" "}
              {formatNumber(filtered.length)} pengajuan
            </span>
            {pageCount > 1 && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => setPage(currentPage - 1)}
                  disabled={currentPage === 0}
                  aria-label="Halaman sebelumnya"
                  className={iconButtonClass}
                >
                  <ChevronLeft className="size-4" />
                </button>
                <span className="px-2 tabular-nums">
                  {currentPage + 1} / {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setPage(currentPage + 1)}
                  disabled={currentPage >= pageCount - 1}
                  aria-label="Halaman berikutnya"
                  className={iconButtonClass}
                >
                  <ChevronRight className="size-4" />
                </button>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
}
