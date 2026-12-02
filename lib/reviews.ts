import { supabaseAdmin } from "@/lib/supabase-admin";
import { isMissingTable } from "@/lib/account";

/*
 * Ulasan pelanggan (tabel public.reviews). Hanya dipakai di server.
 */

export type Review = {
  id: string;
  display_name: string;
  device: string | null;
  rating: number;
  comment: string;
  is_sample: boolean;
  created_at: string;
  sell_request_reference: string | null;
};

export const REVIEW_MIN = 10;
export const REVIEW_MAX = 600;

const FIELDS = "id, display_name, device, rating, comment, is_sample, created_at, sell_request_reference";

function logError(error: { code?: string; message: string }) {
  console.error(
    isMissingTable(error)
      ? "Tabel reviews belum dibuat. Jalankan supabase/reviews.sql di Supabase."
      : `Gagal membaca ulasan: ${error.message}`
  );
}

/** Ulasan yang tampil di website + rata-rata rating. */
export async function getPublishedReviews(limit = 6) {
  const { data, error, count } = await supabaseAdmin
    .from("reviews")
    .select(FIELDS, { count: "exact" })
    .eq("is_published", true)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    logError(error);
    return { reviews: [] as Review[], total: 0, average: 0 };
  }

  // Rata-rata dari semua ulasan yang tampil (bukan hanya yang dimuat).
  const { data: ratings } = await supabaseAdmin.from("reviews").select("rating").eq("is_published", true);
  const all = (ratings ?? []) as { rating: number }[];
  const average = all.length ? all.reduce((sum, row) => sum + row.rating, 0) / all.length : 0;

  return { reviews: (data ?? []) as Review[], total: count ?? all.length, average };
}

/** Ulasan milik user untuk transaksi-transaksi tertentu (key: nomor referensi). */
export async function getReviewsForReferences(references: string[]) {
  const map = new Map<string, Review>();
  if (references.length === 0) return map;

  const { data, error } = await supabaseAdmin.from("reviews").select(FIELDS).in("sell_request_reference", references);
  if (error) {
    logError(error);
    return map;
  }
  for (const review of (data ?? []) as Review[]) {
    if (review.sell_request_reference) map.set(review.sell_request_reference, review);
  }
  return map;
}

/** "Budi Santoso Wijaya" -> "Budi S." (nama lengkap tidak ditampilkan publik). */
export function publicName(fullName: string | null | undefined, username: string) {
  const parts = String(fullName ?? "").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return username;
  const first = parts[0].slice(0, 20);
  return parts.length > 1 ? `${first} ${parts[parts.length - 1].charAt(0).toUpperCase()}.` : first;
}
