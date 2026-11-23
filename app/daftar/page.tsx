import type { Metadata } from "next";
import AuthPage, { type AuthSearchParams } from "@/app/masuk/AuthPage";

export const metadata: Metadata = {
  title: "Daftar | Qira Store",
  description: "Buat akun Qira Store dengan Google untuk mengajukan penjualan HP dan memantau statusnya.",
  robots: { index: false },
};

export default function SignUpPage({ searchParams }: { searchParams: AuthSearchParams }) {
  return <AuthPage searchParams={searchParams} mode="daftar" />;
}
