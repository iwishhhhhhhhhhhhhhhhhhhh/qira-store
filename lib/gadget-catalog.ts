import { cache } from "react";
import type { GadgetBrand } from "@/data/gadgets";
import { supabaseAdmin } from "@/lib/supabase-admin";

type GadgetRow = {
  id: string;
  brand: string;
  name: string;
  base_price: number;
  image_url: string | null;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Katalog gadget, dibaca langsung dari tabel gadget_models.
 * Hanya model yang aktif di admin yang ditampilkan.
 * Jika database gagal dibaca, katalog dikembalikan kosong (tanpa data cadangan).
 */
// cache(): satu query per request walau dipanggil halaman dan footer sekaligus.
export const getGadgetCatalog = cache(async (): Promise<GadgetBrand[]> => {
  const brands = new Map<string, GadgetBrand>();

  try {
    const { data, error } = await supabaseAdmin
      .from("gadget_models")
      .select("id, brand, name, base_price, image_url")
      .eq("is_active", true)
      .order("name", { ascending: true });

    if (error) throw error;

    for (const row of (data ?? []) as GadgetRow[]) {
      const brandId = slugify(row.brand);
      if (!brandId) continue;

      let brand = brands.get(brandId);
      if (!brand) {
        brand = { id: brandId, name: row.brand, models: [] };
        brands.set(brandId, brand);
      }

      brand.models.push({
        id: row.id,
        name: row.name,
        basePrice: row.base_price,
        image: row.image_url ?? undefined,
      });
    }
  } catch (error) {
    console.error("Gagal membaca gadget dari database:", error);
  }

  return Array.from(brands.values());
});
