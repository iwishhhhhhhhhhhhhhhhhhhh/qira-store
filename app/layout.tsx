import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import TopLoader from "@/components/TopLoader";
import MotionProvider from "@/components/MotionProvider";
import Analytics from "@/components/Analytics";
import { Suspense } from "react";
import { SITE_URL } from "@/lib/site-url";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "Qira Store | Jual HP Bekas dengan Harga yang Jelas",
  description:
    "Cek estimasi harga HP bekas kamu berdasarkan model, memori, dan kondisinya. Harga penawaran langsung keluar setelah kamu mengisi kondisi HP.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable} data-scroll-behavior="smooth">
      <body>
        <TopLoader />
        <MotionProvider>{children}</MotionProvider>
        <Suspense fallback={null}>
          <Analytics />
        </Suspense>
      </body>
    </html>
  );
}
