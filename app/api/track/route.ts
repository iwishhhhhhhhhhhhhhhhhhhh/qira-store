import { createHash } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { allow, clientIp } from "@/lib/rate-limit";
import { classifySource, clip, isBot, parseUserAgent } from "@/lib/analytics";

export const runtime = "nodejs";

const UUID = /^[0-9a-f-]{36}$/i;

// Pengunjung unik tanpa cookie: hash (IP + browser + tanggal + rahasia server).
// Berganti tiap hari dan IP tidak disimpan.
function visitorId(request: NextRequest, userAgent: string) {
  const ip =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "0.0.0.0";
  const day = new Date().toISOString().slice(0, 10);
  return createHash("sha256")
    .update(`${process.env.ADMIN_SESSION_SECRET ?? "qira"}|${day}|${ip}|${userAgent}`)
    .digest("hex")
    .slice(0, 24);
}

function headerText(request: NextRequest, ...names: string[]) {
  for (const name of names) {
    const value = request.headers.get(name);
    if (value) {
      try {
        return decodeURIComponent(value).slice(0, 80);
      } catch {
        return value.slice(0, 80);
      }
    }
  }
  return null;
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  if (!body || typeof body !== "object") return new NextResponse(null, { status: 204 });

  // Cegah statistik dibanjiri data palsu dari satu alamat.
  if (!(await allow("trackIp", clientIp(request)))) return new NextResponse(null, { status: 204 });

  try {
    // Lama halaman dibuka, dikirim saat user pindah/menutup halaman.
    if (body.type === "leave") {
      const id = clip(body.id, 36);
      const duration = Number(body.duration_ms);
      if (id && UUID.test(id) && Number.isFinite(duration) && duration > 0) {
        await supabaseAdmin
          .from("page_views")
          .update({ duration_ms: Math.min(Math.round(duration), 60 * 60 * 1000) })
          .eq("id", id)
          .is("duration_ms", null);
      }
      return new NextResponse(null, { status: 204 });
    }

    const userAgent = request.headers.get("user-agent") ?? "";
    // Bot mesin pencari dan kunjungan admin sendiri tidak dihitung.
    if (isBot(userAgent) || (await isAdminAuthenticated())) {
      return NextResponse.json({ id: null });
    }

    const path = clip(body.path, 300);
    if (!path || !path.startsWith("/") || path.startsWith("/admin") || path.startsWith("/api")) {
      return NextResponse.json({ id: null });
    }

    let referrerHost: string | null = null;
    const referrer = clip(body.referrer, 500);
    if (referrer) {
      try {
        const host = new URL(referrer).hostname.toLowerCase();
        if (host && host !== request.nextUrl.hostname) referrerHost = host;
      } catch {
        // referrer tidak valid: anggap kunjungan langsung
      }
    }

    const utmSource = clip(body.utm_source, 80);
    const { device, browser, os } = parseUserAgent(userAgent);

    const { data, error } = await supabaseAdmin
      .from("page_views")
      .insert({
        host: request.nextUrl.hostname,
        path,
        is_entry: body.is_entry === true,
        session_id: clip(body.session_id, 40),
        visitor_id: visitorId(request, userAgent),
        referrer_host: referrerHost,
        source: classifySource(referrerHost, utmSource),
        utm_source: utmSource,
        utm_medium: clip(body.utm_medium, 80),
        utm_campaign: clip(body.utm_campaign, 120),
        search_query: clip(body.search_query, 120)?.toLowerCase() ?? null,
        device,
        browser,
        os,
        country: headerText(request, "x-vercel-ip-country", "cf-ipcountry"),
        city: headerText(request, "x-vercel-ip-city", "cf-ipcity"),
        not_found: body.not_found === true,
      })
      .select("id")
      .single();

    if (error) throw error;
    return NextResponse.json({ id: data.id });
  } catch (error) {
    // Statistik bersifat tambahan: jangan pernah mengganggu pengunjung.
    console.error("Gagal mencatat kunjungan:", error);
    return NextResponse.json({ id: null });
  }
}
