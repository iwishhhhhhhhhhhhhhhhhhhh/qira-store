import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { getGadgetCatalog } from "@/lib/gadget-catalog";
import CatalogClient from "./CatalogClient";

export const metadata: Metadata = {
  title: "Katalog Gadget | Qira Store",
  description: "Lihat daftar gadget yang bisa dijual di Qira Store beserta estimasi harga tertingginya.",
};

type CatalogPageProps = {
  searchParams: Promise<{
    brand?: string | string[];
    q?: string | string[];
  }>;
};

function first(value: string | string[] | undefined) {
  return (Array.isArray(value) ? value[0] : value)?.trim() ?? "";
}

export default async function CatalogPage({ searchParams }: CatalogPageProps) {
  const params = await searchParams;
  const brands = await getGadgetCatalog();

  const brandParam = first(params.brand);
  const query = first(params.q);

  // Cocokkan "apple", "Apple", atau "APPLE" ke id brand yang ada.
  const matchedBrand = brands.find(
    (brand) =>
      brand.id === brandParam.toLowerCase() ||
      brand.name.toLowerCase() === brandParam.toLowerCase()
  );

  const updatedAt = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Jakarta",
  }).format(new Date());

  return (
    <PageTransition>
      <main className="min-h-screen bg-white text-body">
        <Navbar />

        {/* key: reset filter saat alamat (?brand= / ?q=) berubah, mis. dari pencarian di Navbar */}
        <CatalogClient
          key={`${brandParam}|${query}`}
          brands={brands}
          initialBrand={matchedBrand?.id ?? "all"}
          initialQuery={query}
          unknownBrand={brandParam && !matchedBrand ? brandParam : ""}
          updatedAt={updatedAt}
        />

        <Footer />
      </main>
    </PageTransition>
  );
}