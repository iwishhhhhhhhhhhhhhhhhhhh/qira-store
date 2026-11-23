import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/*
 * Dipanggil Vercel Cron sekali sehari (lihat vercel.json). Membaca satu baris
 * dari database supaya project Supabase gratis tidak di-pause karena dianggap
 * tidak aktif. Vercel mengirim header "Authorization: Bearer <CRON_SECRET>".
 */
function authorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const received = Buffer.from(request.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return received.length === expected.length && timingSafeEqual(received, expected);
}

export async function GET(request: Request) {
  if (!authorized(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { error } = await supabaseAdmin.from("gadget_models").select("id").limit(1);

  if (error) {
    console.error("Health check database gagal:", error.message);
    return NextResponse.json({ ok: false }, { status: 503 });
  }

  return NextResponse.json({ ok: true, at: new Date().toISOString() });
}
