import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site-url";

// robots.txt: halaman pribadi (admin, akun, form) tidak perlu masuk Google.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/api/", "/masuk", "/daftar", "/transaksi", "/sell", "/auth/", "/lengkapi-akun", "/lupa-password"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
