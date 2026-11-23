import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import PageTransition from "@/components/PageTransition";
import { getGadgetCatalog } from "@/lib/gadget-catalog";
import { supabaseAdmin } from "@/lib/supabase-admin";
import StorageSelector from "./StorageSelector";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ model: string }> };

async function findModel(modelId: string) {
  const brands = await getGadgetCatalog();

  for (const brand of brands) {
    const model = brand.models.find((item) => item.id === modelId);

    if (model) {
      // "iPhone 15" -> "Apple iPhone 15", "Samsung Galaxy S23" tetap apa adanya
      const title = model.name.toLowerCase().startsWith(brand.name.toLowerCase())
        ? model.name
        : `${brand.name} ${model.name}`;

      return { brand, model, title };
    }
  }

  return null;
}

// Jumlah pengajuan penjualan ASLI untuk HP ini (bukan angka karangan).
async function countRequests(brandName: string, modelName: string) {
  try {
    const { count, error } = await supabaseAdmin
      .from("sell_requests")
      .select("reference", { count: "exact", head: true })
      .eq("brand", brandName)
      .eq("model", modelName);

    if (error) throw error;
    return count ?? 0;
  } catch (error) {
    console.error("Gagal menghitung pengajuan:", error);
    return 0;
  }
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { model } = await params;
  const found = await findModel(model.toLowerCase());

  return {
    title: found
      ? `Jual ${found.title} | Qira Store`
      : "Gadget tidak ditemukan | Qira Store",
  };
}

export default async function GadgetPage({ params }: PageProps) {
  const { model: modelParam } = await params;
  const found = await findModel(modelParam.toLowerCase());

  if (!found) notFound();

  const requests = await countRequests(found.brand.name, found.model.name);

  return (
    <PageTransition>
      <main className="min-h-screen bg-paper text-body">
        <Navbar />

        <StorageSelector
          brandId={found.brand.id}
          modelId={found.model.id}
          brandName={found.brand.name}
          modelName={found.model.name}
          title={found.title}
          image={found.model.image}
          basePrice={found.model.basePrice}
          requests={requests}
        />

        <Footer />
      </main>
    </PageTransition>
  );
}