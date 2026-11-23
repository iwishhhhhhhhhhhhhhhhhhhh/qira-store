import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import PageTransition from "@/components/PageTransition";
import { getCurrentUser } from "@/lib/supabase/server";
import { completeAccountHref, getProfile } from "@/lib/account";
import { loginHref } from "@/lib/auth-redirect";
import SellForm from "./SellForm";

export const metadata: Metadata = {
  title: "Ajukan Penjualan | Qira Store",
};

type PageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

// "6281234567890" (format Supabase) -> "081234567890"
function localPhone(phone: string | undefined) {
  if (!phone) return "";
  return phone.replace(/^\+?62/, "0");
}

export default async function SellPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const user = await getCurrentUser();

  // Wajib login supaya pengajuan tersimpan di akun dan statusnya bisa dipantau.
  // Setelah login, user kembali ke halaman ini dengan data HP yang sama.
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (typeof value === "string") query.set(key, value);
  }
  const here = `/sell?${query.toString()}`;

  if (!user) redirect(loginHref(here));

  // Akun baru dari Google wajib membuat username & password dulu.
  const profile = await getProfile(user.id);
  if (!profile) redirect(completeAccountHref(here));

  const meta = user.user_metadata ?? {};
  const initialName = String(profile.full_name ?? meta.full_name ?? meta.name ?? "").slice(0, 100);

  return (
    <PageTransition>
      <Suspense fallback={<main className="min-h-screen bg-paper" />}>
        <SellForm initialName={initialName} initialPhone={localPhone(user.phone)} />
      </Suspense>
    </PageTransition>
  );
}
