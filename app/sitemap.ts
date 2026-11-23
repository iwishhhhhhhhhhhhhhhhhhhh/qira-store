import type { MetadataRoute } from "next";
import { getGadgetCatalog } from "@/lib/gadget-catalog";
import { SITE_URL } from "@/lib/site-url";

// Daftar halaman untuk Google (sitemap.xml). Halaman HP diambil dari katalog aktif.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const catalog = await getGadgetCatalog();
  const now = new Date();

  return [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/catalog`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    ...catalog.flatMap((brand) =>
      brand.models.map((model) => ({
        url: `${SITE_URL}/gadget/${model.id}`,
        lastModified: now,
        changeFrequency: "weekly" as const,
        priority: 0.8,
      }))
    ),
  ];
}
