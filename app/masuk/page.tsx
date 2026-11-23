import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthPage from "./AuthPage";

export const metadata: Metadata = {
  title: "Masuk | Qira Store",
  description: "Masuk ke akun Qira Store untuk mengajukan penjualan HP dan melihat statusnya.",
  robots: { index: false },
};

type PageProps = {
  searchParams: Promise<{ next?: string | string[]; error?: string | string[]; mode?: string | string[] }>;
};

export default async function LoginPage({ searchParams }: PageProps) {
  const params = await searchParams;

  // Link lama "/masuk?mode=daftar" sekarang punya halaman sendiri.
  if (params.mode === "daftar") {
    const query = new URLSearchParams();
    for (const key of ["next", "error"] as const) {
      const value = params[key];
      if (typeof value === "string") query.set(key, value);
    }
    const qs = query.toString();
    redirect(`/daftar${qs ? `?${qs}` : ""}`);
  }

  return <AuthPage searchParams={Promise.resolve(params)} mode="masuk" />;
}
