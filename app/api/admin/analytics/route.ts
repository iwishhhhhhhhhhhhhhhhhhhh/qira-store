import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { SEARCH_ENGINES } from "@/lib/analytics";

export const runtime = "nodejs";

type View = {
  id: string;
  created_at: string;
  host: string | null;
  path: string;
  is_entry: boolean;
  session_id: string | null;
  visitor_id: string | null;
  referrer_host: string | null;
  source: string | null;
  utm_source: string | null;
  utm_medium: string | null;
  utm_campaign: string | null;
  search_query: string | null;
  device: string | null;
  browser: string | null;
  os: string | null;
  country: string | null;
  city: string | null;
  duration_ms: number | null;
  not_found: boolean;
};

const RANGES: Record<string, number> = { today: 1, "7d": 7, "30d": 30, "90d": 90 };
const TZ_OFFSET_MS = 7 * 60 * 60 * 1000; // WIB
const DAY_MS = 24 * 60 * 60 * 1000;
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

// Awal hari (WIB) dalam UTC.
function startOfDayWib(time: number) {
  return Math.floor((time + TZ_OFFSET_MS) / DAY_MS) * DAY_MS - TZ_OFFSET_MS;
}

function dayKey(time: number) {
  return new Date(time + TZ_OFFSET_MS).toISOString().slice(0, 10);
}

async function fetchViews(fromIso: string) {
  const rows: View[] = [];
  const pageSize = 1000;
  for (let offset = 0; offset < 100_000; offset += pageSize) {
    const { data, error } = await supabaseAdmin
      .from("page_views")
      .select("*")
      .gte("created_at", fromIso)
      .order("created_at", { ascending: false })
      .range(offset, offset + pageSize - 1);
    if (error) throw error;
    rows.push(...((data ?? []) as View[]));
    if (!data || data.length < pageSize) break;
  }
  return rows;
}

function countBy<T>(items: T[], key: (item: T) => string | null | undefined, limit = 10) {
  const map = new Map<string, number>();
  for (const item of items) {
    const value = key(item);
    if (!value) continue;
    map.set(value, (map.get(value) ?? 0) + 1);
  }
  return Array.from(map, ([label, count]) => ({ label, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit);
}

function summarize(views: View[]) {
  const sessions = new Map<string, View[]>();
  for (const view of views) {
    const key = view.session_id ?? view.id;
    const list = sessions.get(key);
    if (list) list.push(view);
    else sessions.set(key, [view]);
  }
  const durations = views.map((v) => v.duration_ms).filter((d): d is number => typeof d === "number" && d > 0);
  const bounced = Array.from(sessions.values()).filter((list) => list.length === 1).length;

  return {
    pageviews: views.length,
    visitors: new Set(views.map((v) => v.visitor_id ?? v.session_id ?? v.id)).size,
    sessions: sessions.size,
    avgDurationMs: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0,
    bounceRate: sessions.size ? bounced / sessions.size : 0,
    viewsPerSession: sessions.size ? views.length / sessions.size : 0,
    sessionMap: sessions,
  };
}

async function countSubmissions(fromIso: string, toIso: string) {
  const { count, error } = await supabaseAdmin
    .from("sell_requests")
    .select("reference", { count: "exact", head: true })
    .gte("created_at", fromIso)
    .lt("created_at", toIso);
  return error ? null : (count ?? 0);
}

export async function GET(request: NextRequest) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Silakan login sebagai admin." }, { status: 401 });
  }

  const rangeKey = RANGES[request.nextUrl.searchParams.get("range") ?? ""] ? request.nextUrl.searchParams.get("range")! : "7d";
  const days = RANGES[rangeKey];
  const includeLocal = request.nextUrl.searchParams.get("local") === "1";

  const now = Date.now();
  const start = startOfDayWib(now) - (days - 1) * DAY_MS;
  const prevStart = start - days * DAY_MS;

  try {
    const all = (await fetchViews(new Date(prevStart).toISOString())).filter(
      (v) => includeLocal || !LOCAL_HOSTS.has(v.host ?? "")
    );

    const current = all.filter((v) => Date.parse(v.created_at) >= start);
    const previous = all.filter((v) => Date.parse(v.created_at) < start);

    const cur = summarize(current);
    const prev = summarize(previous);

    const [submissions, prevSubmissions] = await Promise.all([
      countSubmissions(new Date(start).toISOString(), new Date(now + 60_000).toISOString()),
      countSubmissions(new Date(prevStart).toISOString(), new Date(start).toISOString()),
    ]);

    // Grafik harian (atau per jam untuk "hari ini").
    const series: { key: string; label: string; pageviews: number; visitors: number }[] = [];
    if (days === 1) {
      for (let hour = 0; hour < 24; hour++) {
        const from = start + hour * 3_600_000;
        const slot = current.filter((v) => {
          const t = Date.parse(v.created_at);
          return t >= from && t < from + 3_600_000;
        });
        series.push({
          key: String(hour),
          label: `${String(hour).padStart(2, "0")}.00`,
          pageviews: slot.length,
          visitors: new Set(slot.map((v) => v.visitor_id)).size,
        });
      }
    } else {
      const byDay = new Map<string, View[]>();
      for (const v of current) {
        const key = dayKey(Date.parse(v.created_at));
        const list = byDay.get(key);
        if (list) list.push(v);
        else byDay.set(key, [v]);
      }
      for (let i = 0; i < days; i++) {
        const key = dayKey(start + i * DAY_MS);
        const slot = byDay.get(key) ?? [];
        series.push({
          key,
          label: new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(key)),
          pageviews: slot.length,
          visitors: new Set(slot.map((v) => v.visitor_id)).size,
        });
      }
    }

    // Halaman paling dilihat.
    const pageMap = new Map<string, View[]>();
    for (const v of current) {
      const list = pageMap.get(v.path);
      if (list) list.push(v);
      else pageMap.set(v.path, [v]);
    }
    const pages = Array.from(pageMap, ([path, list]) => {
      const durations = list.map((v) => v.duration_ms).filter((d): d is number => typeof d === "number" && d > 0);
      return {
        path,
        views: list.length,
        visitors: new Set(list.map((v) => v.visitor_id)).size,
        entries: list.filter((v) => v.is_entry).length,
        avgDurationMs: durations.length ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0,
      };
    })
      .sort((a, b) => b.views - a.views)
      .slice(0, 15);

    // Satu baris per sesi untuk sumber, perangkat, dll.
    const sessionFirst = Array.from(cur.sessionMap.values()).map((list) =>
      list.reduce((a, b) => (Date.parse(a.created_at) <= Date.parse(b.created_at) ? a : b))
    );

    const searchSessions = sessionFirst.filter((v) => SEARCH_ENGINES.includes(v.source ?? "")).length;

    // Corong: berapa sesi yang sampai ke tiap langkah jual.
    const reached = (test: (path: string) => boolean) =>
      Array.from(cur.sessionMap.values()).filter((list) => list.some((v) => test(v.path))).length;
    const funnel = [
      { label: "Masuk website", count: cur.sessions },
      { label: "Lihat katalog / HP", count: reached((p) => p.startsWith("/catalog") || p.startsWith("/gadget")) },
      { label: "Buka detail HP", count: reached((p) => p.startsWith("/gadget")) },
      { label: "Isi kondisi HP", count: reached((p) => p.startsWith("/survey")) },
      { label: "Isi data diri", count: reached((p) => p.startsWith("/sell")) },
      { label: "Pengajuan terkirim", count: submissions ?? 0 },
    ];

    // Jam ramai (WIB).
    const hours = Array.from({ length: 24 }, (_, hour) => ({ hour, count: 0 }));
    for (const v of current) hours[new Date(Date.parse(v.created_at) + TZ_OFFSET_MS).getUTCHours()].count++;

    return NextResponse.json({
      range: rangeKey,
      includeLocal,
      totals: {
        pageviews: cur.pageviews,
        visitors: cur.visitors,
        sessions: cur.sessions,
        avgDurationMs: cur.avgDurationMs,
        bounceRate: cur.bounceRate,
        viewsPerSession: cur.viewsPerSession,
        submissions,
        conversionRate: submissions !== null && cur.sessions ? submissions / cur.sessions : null,
        searchShare: sessionFirst.length ? searchSessions / sessionFirst.length : 0,
      },
      previous: {
        pageviews: prev.pageviews,
        visitors: prev.visitors,
        sessions: prev.sessions,
        avgDurationMs: prev.avgDurationMs,
        bounceRate: prev.bounceRate,
        submissions: prevSubmissions,
      },
      series,
      pages,
      entryPages: countBy(current.filter((v) => v.is_entry), (v) => v.path, 10),
      sources: countBy(sessionFirst, (v) => v.source ?? "Langsung", 10),
      referrers: countBy(sessionFirst, (v) => v.referrer_host, 10),
      campaigns: countBy(sessionFirst, (v) => (v.utm_campaign ? `${v.utm_campaign}${v.utm_source ? ` · ${v.utm_source}` : ""}` : null), 10),
      searches: countBy(current, (v) => v.search_query, 15),
      devices: countBy(sessionFirst, (v) => v.device, 5),
      browsers: countBy(sessionFirst, (v) => v.browser, 6),
      os: countBy(sessionFirst, (v) => v.os, 6),
      countries: countBy(sessionFirst, (v) => v.country ?? "Tidak diketahui", 8),
      cities: countBy(sessionFirst, (v) => v.city, 8),
      notFound: countBy(current.filter((v) => v.not_found), (v) => v.path, 10),
      hours,
      funnel,
      recent: current.slice(0, 25).map((v) => ({
        id: v.id,
        at: v.created_at,
        path: v.path,
        source: v.source,
        device: v.device,
        browser: v.browser,
        country: v.country,
        city: v.city,
        entry: v.is_entry,
        notFound: v.not_found,
      })),
    });
  } catch (error) {
    const code = (error as { code?: string })?.code;
    // Tabel belum dibuat: tampilkan petunjuk di dashboard.
    if (code === "42P01" || code === "PGRST205") {
      return NextResponse.json({ setupRequired: true });
    }
    console.error("Gagal mengambil statistik:", error);
    return NextResponse.json({ error: "Gagal mengambil data traffic." }, { status: 500 });
  }
}
