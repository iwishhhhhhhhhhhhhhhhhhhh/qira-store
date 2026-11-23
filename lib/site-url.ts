// Alamat utama website untuk SEO (sitemap, robots, link kanonik).
// Isi NEXT_PUBLIC_SITE_URL di .env.local / hosting, mis. https://qirastore.com
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
