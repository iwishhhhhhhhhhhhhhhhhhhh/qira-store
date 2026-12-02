import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCurrentUser } from "@/lib/supabase/server";
import { getProfile, isMissingTable } from "@/lib/account";
import { REVIEW_MAX, REVIEW_MIN, publicName } from "@/lib/reviews";
import { formatStorage } from "@/lib/price-calculator";
import { gadgetTitle } from "@/lib/format";
import { TOO_MANY, allow } from "@/lib/rate-limit";

export const runtime = "nodejs";

function fail(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/*
 * Menulis ulasan. Syarat (dicek di server, bukan di browser):
 * - sudah login dan akunnya lengkap,
 * - transaksi milik user ini dan statusnya "completed",
 * - belum pernah diulas (satu ulasan per transaksi, dijaga database).
 */
export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return fail("Sesi kamu sudah berakhir. Silakan masuk lagi.", 401);

  const profile = await getProfile(user.id);
  if (!profile) return fail("Lengkapi akunmu dulu sebelum menulis ulasan.", 403);

  if (!(await allow("reviewUser", user.id))) return fail(TOO_MANY, 429);

  const body = await request.json().catch(() => null);
  const reference = String(body?.reference ?? "").trim();
  const rating = Number(body?.rating);
  const comment = String(body?.comment ?? "").trim().replace(/\s+/g, " ");

  if (!/^QIRA-[A-Z0-9]{8}$/.test(reference)) return fail("Transaksi tidak valid.");
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return fail("Pilih rating 1 sampai 5 bintang.");
  if (comment.length < REVIEW_MIN) return fail(`Ulasan minimal ${REVIEW_MIN} karakter.`);
  if (comment.length > REVIEW_MAX) return fail(`Ulasan maksimal ${REVIEW_MAX} karakter.`);

  const { data: sale, error: saleError } = await supabaseAdmin
    .from("sell_requests")
    .select("reference, brand, model, storage, status")
    .eq("reference", reference)
    .eq("user_id", user.id)
    .maybeSingle();

  if (saleError) {
    console.error("Gagal memeriksa transaksi untuk ulasan:", saleError.message);
    return fail("Ulasan belum bisa dikirim. Coba lagi.", 500);
  }
  if (!sale) return fail("Transaksi tidak ditemukan di akunmu.", 404);
  if (sale.status !== "completed") return fail("Ulasan bisa ditulis setelah transaksi selesai.", 403);

  const { error } = await supabaseAdmin.from("reviews").insert({
    user_id: user.id,
    sell_request_reference: reference,
    display_name: publicName(profile.full_name, profile.username),
    device: `${gadgetTitle(sale.brand, sale.model)} ${formatStorage(sale.storage)}`.slice(0, 120),
    rating,
    comment,
  });

  if (error) {
    if (error.code === "23505") return fail("Kamu sudah memberi ulasan untuk transaksi ini.", 409);
    if (isMissingTable(error)) {
      console.error("Tabel reviews belum dibuat. Jalankan supabase/reviews.sql.");
      return fail("Fitur ulasan sedang tidak tersedia.", 503);
    }
    console.error("Gagal menyimpan ulasan:", error.message);
    return fail("Ulasan belum bisa dikirim. Coba lagi.", 500);
  }

  return NextResponse.json({ ok: true }, { status: 201 });
}
