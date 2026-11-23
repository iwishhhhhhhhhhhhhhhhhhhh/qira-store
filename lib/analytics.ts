// Pembantu statistik kunjungan: membaca User-Agent dan asal kunjungan.
// Dipakai oleh /api/track (pencatat) dan /api/admin/analytics (laporan).

const BOT_PATTERN =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora link|whatsapp\/|telegrambot|discordbot|preview|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|curl|wget|python|axios|node-fetch|go-http/i;

export function isBot(userAgent: string) {
  return !userAgent || BOT_PATTERN.test(userAgent);
}

export function parseUserAgent(ua: string) {
  const device = /ipad|tablet|(android(?!.*mobile))/i.test(ua)
    ? "tablet"
    : /mobi|iphone|ipod|android/i.test(ua)
      ? "mobile"
      : "desktop";

  const browser = /edg\//i.test(ua)
    ? "Edge"
    : /opr\/|opera/i.test(ua)
      ? "Opera"
      : /samsungbrowser/i.test(ua)
        ? "Samsung Internet"
        : /firefox|fxios/i.test(ua)
          ? "Firefox"
          : /chrome|crios/i.test(ua)
            ? "Chrome"
            : /safari/i.test(ua)
              ? "Safari"
              : "Lainnya";

  const os = /windows/i.test(ua)
    ? "Windows"
    : /iphone|ipad|ipod/i.test(ua)
      ? "iOS"
      : /android/i.test(ua)
        ? "Android"
        : /mac os/i.test(ua)
          ? "macOS"
          : /linux/i.test(ua)
            ? "Linux"
            : "Lainnya";

  return { device, browser, os };
}

// Nama sumber yang mudah dibaca. Mesin pencari dipisah supaya laporan SEO jelas.
const SOURCES: [RegExp, string][] = [
  [/(^|\.)google\./, "Google"],
  [/(^|\.)bing\.com$/, "Bing"],
  [/(^|\.)yahoo\./, "Yahoo"],
  [/duckduckgo\.com$/, "DuckDuckGo"],
  [/(^|\.)instagram\.com$|^l\.instagram\.com$/, "Instagram"],
  [/(^|\.)facebook\.com$|^fb\.me$|^l\.facebook\.com$|^m\.facebook\.com$/, "Facebook"],
  [/(^|\.)tiktok\.com$/, "TikTok"],
  [/(^|\.)whatsapp\.(com|net)$|^wa\.me$/, "WhatsApp"],
  [/(^|\.)t\.co$|(^|\.)twitter\.com$|(^|\.)x\.com$/, "X / Twitter"],
  [/(^|\.)youtube\.com$|^youtu\.be$/, "YouTube"],
  [/(^|\.)linkedin\.com$|^lnkd\.in$/, "LinkedIn"],
  [/(^|\.)threads\.net$/, "Threads"],
];

export const SEARCH_ENGINES = ["Google", "Bing", "Yahoo", "DuckDuckGo"];

export function classifySource(referrerHost: string | null, utmSource: string | null) {
  if (utmSource) {
    const value = utmSource.toLowerCase();
    for (const [, name] of SOURCES) if (value.includes(name.toLowerCase().split(" ")[0])) return name;
    if (value === "ig") return "Instagram";
    if (value === "fb") return "Facebook";
    if (value === "wa") return "WhatsApp";
    return utmSource.slice(0, 40);
  }
  if (!referrerHost) return "Langsung";
  for (const [pattern, name] of SOURCES) if (pattern.test(referrerHost)) return name;
  return referrerHost.replace(/^www\./, "");
}

export function clip(value: unknown, max = 200) {
  return typeof value === "string" && value.trim() ? value.trim().slice(0, max) : null;
}
