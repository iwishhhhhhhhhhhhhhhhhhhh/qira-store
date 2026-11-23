"use client";

import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChartLine,
  ChevronRight,
  ExternalLink,
  Inbox,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Percent,
  Smartphone,
  Sun,
  X,
  type LucideIcon,
} from "lucide-react";
import { formatCompactRupiah, request, timeAgo, type AdminTab, type SellRequest } from "./panels/shared";
import { Badge, buttonClass, cx, iconButtonClass, useDismiss } from "./panels/ui";
import { OverviewPanel } from "./panels/OverviewPanel";
import { GadgetsPanel } from "./panels/GadgetsPanel";
import { RulesPanel } from "./panels/RulesPanel";
import { SellRequestsPanel } from "./panels/SellRequestsPanel";
import { TrafficPanel } from "./panels/TrafficPanel";

/* --------------------------- Preferensi tersimpan ------------------------- */
// Tema & sidebar dilipat disimpan di localStorage dan hanya berlaku di admin.

const PREF_EVENT = "qira-admin-pref-change";

function subscribePrefs(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(PREF_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(PREF_EVENT, callback);
  };
}

function readPref(key: string, on: string) {
  try {
    return window.localStorage.getItem(key) === on;
  } catch {
    return false;
  }
}

function writePref(key: string, value: string) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Penyimpanan diblokir browser: abaikan.
  }
  window.dispatchEvent(new Event(PREF_EVENT));
}

const THEME_KEY = "qira-admin-theme";
const SIDEBAR_KEY = "qira-admin-sidebar";
const serverFalse = () => false;

function useAdminPrefs() {
  const isDark = useSyncExternalStore(subscribePrefs, () => readPref(THEME_KEY, "dark"), serverFalse);
  const collapsed = useSyncExternalStore(subscribePrefs, () => readPref(SIDEBAR_KEY, "collapsed"), serverFalse);
  return {
    isDark,
    collapsed,
    setDark: (dark: boolean) => writePref(THEME_KEY, dark ? "dark" : "light"),
    setCollapsed: (value: boolean) => writePref(SIDEBAR_KEY, value ? "collapsed" : "open"),
  };
}

/* --------------------------- Salam & tanggal (WIB) ------------------------ */

const noopSubscribe = () => () => {};

function todayText() {
  const now = new Date();
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { hour: "numeric", hour12: false, timeZone: "Asia/Jakarta" }).format(now)
  );
  const greeting = hour < 11 ? "Selamat pagi" : hour < 15 ? "Selamat siang" : hour < 18 ? "Selamat sore" : "Selamat malam";
  const date = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(now);
  return `${greeting}|${date}`;
}

/* ------------------------------ Konfigurasi ------------------------------- */

type NavItem = { tab: AdminTab; title: string; Icon: LucideIcon };

const NAV_GROUPS: { label: string; items: NavItem[] }[] = [
  {
    label: "Ringkasan",
    items: [
      { tab: "overview", title: "Dashboard", Icon: LayoutDashboard },
      { tab: "traffic", title: "Traffic & SEO", Icon: ChartLine },
    ],
  },
  {
    label: "Katalog",
    items: [
      { tab: "gadgets", title: "Gadget", Icon: Smartphone },
      { tab: "rules", title: "Aturan potongan", Icon: Percent },
    ],
  },
  {
    label: "Penjualan",
    items: [{ tab: "requests", title: "Pengajuan", Icon: Inbox }],
  },
];

const PAGE_INFO: Record<AdminTab, { section: string; title: string; subtitle: string }> = {
  overview: {
    section: "Ringkasan",
    title: "Dashboard",
    subtitle: "Ringkasan pengajuan, katalog, dan pengunjung Qira Store.",
  },
  traffic: {
    section: "Ringkasan",
    title: "Traffic & SEO",
    subtitle: "Siapa yang berkunjung, dari mana, dan halaman apa yang mereka buka.",
  },
  gadgets: {
    section: "Katalog",
    title: "Manajemen gadget",
    subtitle: "Kelola model HP yang tampil di katalog beserta harga dasarnya.",
  },
  rules: {
    section: "Katalog",
    title: "Aturan potongan",
    subtitle: "Atur potongan harga berdasarkan kondisi HP pelanggan.",
  },
  requests: {
    section: "Penjualan",
    title: "Pengajuan penjualan",
    subtitle: "Pantau dan tindak lanjuti pengajuan jual dari pelanggan.",
  },
};

/* -------------------------------- Sidebar --------------------------------- */

function Sidebar({
  tab,
  onSelect,
  collapsed,
  onToggleCollapse,
  pendingCount,
  loggingOut,
  onLogout,
  onClose,
}: {
  tab: AdminTab;
  onSelect: (tab: AdminTab) => void;
  collapsed: boolean;
  onToggleCollapse?: () => void;
  pendingCount: number;
  loggingOut: boolean;
  onLogout: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="flex h-full flex-col bg-adm-side text-adm-side-fg">
      {/* Merek */}
      <div className={cx("flex h-14 shrink-0 items-center border-b border-adm-side-line", collapsed ? "justify-center px-2" : "gap-2.5 px-4")}>
        <Image src="/brand/qira-mark.png" alt="" width={276} height={240} priority className="h-[26px] w-auto" />
        {!collapsed && (
          <>
            <Image
              src="/brand/qira-wordmark-white.png"
              alt="Qira Store"
              width={1411}
              height={200}
              priority
              className="h-[13px] w-auto translate-y-px"
            />
            <span className="ml-auto rounded border border-adm-side-line px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-adm-side-fg">
              Admin
            </span>
          </>
        )}
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup menu"
            className="ml-2 grid size-8 place-content-center rounded-md text-adm-side-fg hover:bg-adm-side-hover hover:text-adm-side-fg-strong"
          >
            <X className="size-4" />
          </button>
        )}
      </div>

      {/* Menu */}
      <nav aria-label="Menu admin" className={cx("flex-1 space-y-6 overflow-y-auto py-5", collapsed ? "px-2" : "px-3")}>
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            {collapsed ? (
              <div className="mx-auto mb-2 h-px w-6 bg-adm-side-line" />
            ) : (
              <p className="mb-1.5 px-2.5 text-[11px] font-medium uppercase tracking-[0.08em] text-adm-side-fg/70">
                {group.label}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => {
                const active = item.tab === tab;
                const badge = item.tab === "requests" ? pendingCount : 0;
                return (
                  <li key={item.tab}>
                    <button
                      type="button"
                      onClick={() => onSelect(item.tab)}
                      title={collapsed ? item.title : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cx(
                        "group relative flex h-9 w-full items-center rounded-md text-[13px] font-medium outline-none transition-colors",
                        "focus-visible:ring-2 focus-visible:ring-[#f0773f]/50",
                        collapsed ? "justify-center" : "gap-3 px-2.5",
                        active
                          ? "bg-white/[0.09] text-adm-side-fg-strong"
                          : "hover:bg-adm-side-hover hover:text-adm-side-fg-strong"
                      )}
                    >
                      {active && (
                        <span className={cx("absolute top-1/2 h-4 w-[3px] -translate-y-1/2 rounded-r bg-[#f0773f]", collapsed ? "-left-2" : "-left-3")} />
                      )}
                      <item.Icon className={cx("size-4 shrink-0", active ? "text-[#f0773f]" : "")} />
                      {!collapsed && <span className="truncate">{item.title}</span>}
                      {badge > 0 &&
                        (collapsed ? (
                          <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-[#f0773f] ring-2 ring-adm-side" />
                        ) : (
                          <span className="ml-auto min-w-5 rounded-full bg-[#f0773f] px-1.5 text-center text-[11px] font-semibold tabular-nums leading-5 text-white">
                            {badge}
                          </span>
                        ))}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Akun */}
      <div className={cx("shrink-0 space-y-1 border-t border-adm-side-line py-3", collapsed ? "px-2" : "px-3")}>
        <a
          href="/"
          target="_blank"
          rel="noreferrer"
          title={collapsed ? "Lihat website" : undefined}
          className={cx(
            "flex h-9 items-center rounded-md text-[13px] font-medium transition-colors hover:bg-adm-side-hover hover:text-adm-side-fg-strong",
            collapsed ? "justify-center" : "gap-3 px-2.5"
          )}
        >
          <ExternalLink className="size-4 shrink-0" />
          {!collapsed && "Lihat website"}
        </a>

        <div className={cx("flex items-center rounded-lg", collapsed ? "flex-col gap-1 pt-1" : "gap-3 px-2.5 py-2")}>
          <span className="grid size-8 shrink-0 place-content-center rounded-full bg-gradient-to-br from-[#f16b34] to-[#b4410f] text-[13px] font-semibold text-white">
            A
          </span>
          {!collapsed && (
            <span className="min-w-0 flex-1">
              <span className="block truncate text-[13px] font-medium text-adm-side-fg-strong">Administrator</span>
              <span className="block truncate text-xs">Qira Store</span>
            </span>
          )}
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            aria-label="Keluar dari dashboard"
            title="Keluar"
            className="grid size-8 shrink-0 place-content-center rounded-md transition-colors hover:bg-adm-side-hover hover:text-adm-side-fg-strong disabled:opacity-50"
          >
            <LogOut className="size-4" />
          </button>
        </div>

        {onToggleCollapse && (
          <button
            type="button"
            onClick={onToggleCollapse}
            className={cx(
              "flex h-9 w-full items-center rounded-md text-[13px] font-medium transition-colors hover:bg-adm-side-hover hover:text-adm-side-fg-strong",
              collapsed ? "justify-center" : "gap-3 px-2.5"
            )}
            title={collapsed ? "Lebarkan sidebar" : undefined}
          >
            {collapsed ? <PanelLeftOpen className="size-4" /> : <PanelLeftClose className="size-4" />}
            {!collapsed && "Ciutkan sidebar"}
          </button>
        )}
      </div>
    </div>
  );
}

/* ----------------------------- Notifikasi ---------------------------------- */

function Notifications({
  pending,
  onOpenRequests,
}: {
  pending: SellRequest[];
  onOpenRequests: () => void;
}) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label={pending.length ? `${pending.length} pengajuan menunggu` : "Notifikasi"}
        title="Notifikasi"
        className={cx(iconButtonClass, "relative size-9", open && "bg-adm-hover text-adm-fg")}
      >
        <Bell className="size-[18px]" />
        {pending.length > 0 && (
          <span className="absolute right-1.5 top-1.5 size-2 rounded-full bg-adm-accent ring-2 ring-adm-surface" />
        )}
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-xl border border-adm-line bg-adm-surface shadow-xl">
          <div className="flex items-center justify-between border-b border-adm-line px-4 py-3">
            <p className="text-sm font-semibold text-adm-fg">Pengajuan menunggu</p>
            <Badge tone={pending.length ? "warning" : "success"}>{pending.length ? `${pending.length} baru` : "Beres"}</Badge>
          </div>

          {pending.length === 0 ? (
            <p className="px-4 py-8 text-center text-[13px] text-adm-fg-2">
              Tidak ada pengajuan yang menunggu. Semua sudah ditindaklanjuti.
            </p>
          ) : (
            <ul className="max-h-80 divide-y divide-adm-line overflow-y-auto">
              {pending.slice(0, 6).map((item) => (
                <li key={item.reference}>
                  <button
                    type="button"
                    onClick={() => {
                      close();
                      onOpenRequests();
                    }}
                    className="flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-adm-subtle"
                  >
                    <span className="mt-0.5 grid size-8 shrink-0 place-content-center rounded-full bg-adm-warn-soft text-adm-warn">
                      <Inbox className="size-4" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-medium text-adm-fg">
                        {item.brand} {item.model}
                      </span>
                      <span className="block truncate text-xs text-adm-fg-2">
                        {item.customer_name} · {timeAgo(item.created_at)}
                      </span>
                    </span>
                    <span className="shrink-0 text-[13px] font-medium text-adm-fg">
                      {formatCompactRupiah(item.estimated_price)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}

          <div className="border-t border-adm-line bg-adm-subtle p-2">
            <button
              type="button"
              onClick={() => {
                close();
                onOpenRequests();
              }}
              className="flex h-8 w-full items-center justify-center gap-1 rounded-md text-[13px] font-medium text-adm-fg-2 transition-colors hover:bg-adm-hover hover:text-adm-fg"
            >
              Buka semua pengajuan <ChevronRight className="size-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------------------- Menu akun ----------------------------------- */

function AccountMenu({ loggingOut, onLogout }: { loggingOut: boolean; onLogout: () => void }) {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const ref = useDismiss(open, close);

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-label="Menu akun"
        className="flex items-center gap-2 rounded-full p-0.5 outline-none transition-colors hover:bg-adm-hover focus-visible:ring-3 focus-visible:ring-adm-accent/30 sm:rounded-lg sm:py-1 sm:pl-1 sm:pr-2"
      >
        <span className="grid size-7 place-content-center rounded-full bg-gradient-to-br from-[#f16b34] to-[#b4410f] text-xs font-semibold text-white">
          A
        </span>
        <span className="hidden text-[13px] font-medium text-adm-fg sm:block">Admin</span>
      </button>

      {open && (
        <div className="absolute right-0 top-full z-40 mt-2 w-60 overflow-hidden rounded-xl border border-adm-line bg-adm-surface p-1 shadow-xl">
          <div className="px-3 py-2.5">
            <p className="text-[13px] font-semibold text-adm-fg">Administrator</p>
            <p className="text-xs text-adm-fg-2">Akses penuh · Qira Store</p>
          </div>
          <div className="my-1 h-px bg-adm-line" />
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="flex h-9 items-center gap-2.5 rounded-md px-3 text-[13px] text-adm-fg transition-colors hover:bg-adm-hover"
          >
            <ExternalLink className="size-4 text-adm-fg-3" /> Lihat website
          </a>
          <button
            type="button"
            onClick={onLogout}
            disabled={loggingOut}
            className="flex h-9 w-full items-center gap-2.5 rounded-md px-3 text-[13px] text-adm-bad transition-colors hover:bg-adm-bad-soft disabled:opacity-60"
          >
            <LogOut className="size-4" /> {loggingOut ? "Keluar..." : "Keluar"}
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------- Dashboard utama ----------------------------- */

export default function AdminDashboard() {
  const router = useRouter();
  const { isDark, collapsed, setDark, setCollapsed } = useAdminPrefs();

  const [tab, setTab] = useState<AdminTab>("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [pending, setPending] = useState<SellRequest[]>([]);

  const today = useSyncExternalStore(noopSubscribe, todayText, () => "");
  const [greeting, dateText] = today ? today.split("|") : ["", ""];

  // Dipanggil saat API membalas 401 (sesi habis) agar kembali ke halaman login.
  const handleUnauthorized = useCallback(() => {
    router.refresh();
  }, [router]);

  // Pengajuan "Menunggu" untuk lencana & notifikasi; diperbarui tiap ganti menu.
  useEffect(() => {
    let cancelled = false;

    request<{ requests: SellRequest[] }>("/api/admin/sell-requests")
      .then((data) => {
        if (!cancelled) setPending(data.requests.filter((item) => item.status === "pending"));
      })
      .catch(() => {
        // Lencana bersifat tambahan; abaikan jika gagal.
      });

    return () => {
      cancelled = true;
    };
  }, [tab]);

  // Tutup menu HP dengan tombol Esc.
  useEffect(() => {
    if (!drawerOpen) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setDrawerOpen(false);
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [drawerOpen]);

  const selectTab = useCallback((next: AdminTab) => {
    setTab(next);
    setDrawerOpen(false);
    window.scrollTo({ top: 0 });
  }, []);

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);

    try {
      await fetch("/api/admin/logout", { method: "POST" });
    } finally {
      // Muat ulang agar server membaca cookie yang sudah dihapus.
      router.refresh();
      setLoggingOut(false);
    }
  }

  const info = PAGE_INFO[tab];
  const isOverview = tab === "overview";

  const sidebarProps = {
    tab,
    onSelect: selectTab,
    pendingCount: pending.length,
    loggingOut,
    onLogout: handleLogout,
  };

  return (
    <div className={cx("admin-shell min-h-screen", isDark && "dark")}>
      <div className="flex min-h-screen">
        {/* Sidebar layar lebar */}
        <aside
          className="sticky top-0 hidden h-screen shrink-0 transition-[width] duration-300 lg:block"
          style={{ width: collapsed ? 68 : 248 }}
        >
          <Sidebar {...sidebarProps} collapsed={collapsed} onToggleCollapse={() => setCollapsed(!collapsed)} />
        </aside>

        {/* Sidebar HP (laci) */}
        <div
          className={cx("fixed inset-0 z-50 lg:hidden", drawerOpen ? "" : "pointer-events-none")}
          aria-hidden={!drawerOpen}
          inert={!drawerOpen}
        >
          <div
            onClick={() => setDrawerOpen(false)}
            className={cx("absolute inset-0 bg-black/45 transition-opacity duration-300", drawerOpen ? "opacity-100" : "opacity-0")}
          />
          <aside
            className={cx(
              "absolute inset-y-0 left-0 w-[272px] max-w-[85vw] shadow-2xl transition-transform duration-300",
              drawerOpen ? "translate-x-0" : "-translate-x-full"
            )}
          >
            <Sidebar {...sidebarProps} collapsed={false} onClose={() => setDrawerOpen(false)} />
          </aside>
        </div>

        <div className="flex min-w-0 flex-1 flex-col">
          {/* Topbar */}
          <header className="sticky top-0 z-30 flex h-14 shrink-0 items-center gap-2 border-b border-adm-line bg-adm-surface/85 px-3 backdrop-blur-md sm:px-6 lg:px-8">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label="Buka menu"
              className={cx(iconButtonClass, "size-9 lg:hidden")}
            >
              <Menu className="size-5" />
            </button>

            <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-1.5 text-[13px]">
              <span className="hidden text-adm-fg-3 sm:inline">Qira Store</span>
              <ChevronRight className="hidden size-3.5 shrink-0 text-adm-fg-3/70 sm:block" />
              <span className="hidden text-adm-fg-3 sm:inline">{info.section}</span>
              <ChevronRight className="hidden size-3.5 shrink-0 text-adm-fg-3/70 sm:block" />
              <span className="truncate font-medium text-adm-fg">{info.title}</span>
            </nav>

            <div className="ml-auto flex items-center gap-1">
              <a href="/" target="_blank" rel="noreferrer" className={cx(buttonClass("ghost", "sm"), "hidden md:inline-flex")}>
                <ExternalLink className="size-3.5" /> Lihat website
              </a>
              <Notifications pending={pending} onOpenRequests={() => selectTab("requests")} />
              <button
                type="button"
                onClick={() => setDark(!isDark)}
                aria-label={isDark ? "Ganti ke mode terang" : "Ganti ke mode gelap"}
                title={isDark ? "Mode terang" : "Mode gelap"}
                className={cx(iconButtonClass, "size-9")}
              >
                {isDark ? <Sun className="size-[18px]" /> : <Moon className="size-[18px]" />}
              </button>
              <span className="mx-1.5 h-5 w-px bg-adm-line" />
              <AccountMenu loggingOut={loggingOut} onLogout={handleLogout} />
            </div>
          </header>

          <main className="mx-auto w-full max-w-[1360px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
            {/* Judul halaman */}
            <div className="mb-6 flex flex-wrap items-end justify-between gap-4 lg:mb-8">
              <div className="min-w-0">
                {isOverview && dateText && (
                  <p className="mb-1 text-[13px] font-medium capitalize text-adm-fg-3">{dateText}</p>
                )}
                <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-adm-fg sm:text-2xl">
                  {isOverview && greeting ? `${greeting}, Admin` : info.title}
                </h1>
                <p className="mt-1 text-sm text-adm-fg-2">{info.subtitle}</p>
              </div>

              {isOverview && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => selectTab("gadgets")} className={buttonClass("secondary")}>
                    <Smartphone className="size-4" /> Kelola gadget
                  </button>
                  <button type="button" onClick={() => selectTab("requests")} className={buttonClass("primary")}>
                    <Inbox className="size-4" /> Tinjau pengajuan
                    {pending.length > 0 && (
                      <span className="rounded-full bg-adm-accent px-1.5 text-[11px] font-semibold leading-[18px] text-white">
                        {pending.length}
                      </span>
                    )}
                  </button>
                </div>
              )}
            </div>

            {/* Konten */}
            {tab === "overview" && <OverviewPanel onUnauthorized={handleUnauthorized} onNavigate={selectTab} />}
            {tab === "traffic" && <TrafficPanel onUnauthorized={handleUnauthorized} />}
            {tab === "gadgets" && <GadgetsPanel onUnauthorized={handleUnauthorized} />}
            {tab === "rules" && <RulesPanel onUnauthorized={handleUnauthorized} />}
            {tab === "requests" && <SellRequestsPanel onUnauthorized={handleUnauthorized} />}

            <footer className="mt-12 flex flex-wrap items-center justify-between gap-2 border-t border-adm-line pt-5 text-xs text-adm-fg-3">
              <span>© {new Date().getFullYear()} Qira Store · Panel admin internal</span>
              <span>Data diperbarui langsung dari server · waktu grafik dalam WIB</span>
            </footer>
          </main>
        </div>
      </div>
    </div>
  );
}
