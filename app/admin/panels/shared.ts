export type AdminTab = "overview" | "traffic" | "gadgets" | "rules" | "requests";

/* ----------------------------- Types & helpers ---------------------------- */

export type Gadget = {
  id: string;
  brand: string;
  name: string;
  base_price: number;
  is_active: boolean;
  image_url: string | null;
};

export type SellRequest = {
  reference: string;
  customer_name: string;
  whatsapp: string;
  address: string;
  notes: string | null;
  brand: string;
  model: string;
  storage: string;
  estimated_price: number;
  status: string;
  created_at?: string;
};

export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

export async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...init,
    headers: { "Content-Type": "application/json" },
    cache: "no-store",
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new ApiError(
      (data as { error?: string }).error || "Terjadi kesalahan.",
      response.status
    );
  }

  return data as T;
}

export function formatRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

// Rp12,5 jt — untuk angka besar di kartu ringkasan.
export function formatCompactRupiah(value: number) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatNumber(value: number) {
  return new Intl.NumberFormat("id-ID").format(value);
}

export function formatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return new Intl.DateTimeFormat("id-ID", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

// "baru saja", "5 mnt lalu", "3 jam lalu", "2 hari lalu", lalu tanggal.
export function timeAgo(value?: string) {
  if (!value) return "";
  const time = Date.parse(value);
  if (Number.isNaN(time)) return "";

  const minutes = Math.floor(Math.max(0, Date.now() - time) / 60_000);
  if (minutes < 1) return "baru saja";
  if (minutes < 60) return `${minutes} mnt lalu`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} jam lalu`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} hari lalu`;

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(time));
}

export function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function whatsappLink(phone: string, text?: string) {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = "62" + digits.slice(1);
  return `https://wa.me/${digits}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

/* --------------------------------- Status --------------------------------- */

export type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "accent";

export const STATUS_OPTIONS: { value: string; label: string; tone: Tone }[] = [
  { value: "pending", label: "Menunggu", tone: "warning" },
  { value: "contacted", label: "Dihubungi", tone: "info" },
  { value: "completed", label: "Selesai", tone: "success" },
  { value: "rejected", label: "Ditolak", tone: "danger" },
];

export function statusInfo(value: string): { value: string; label: string; tone: Tone } {
  return (
    STATUS_OPTIONS.find((option) => option.value === value) ?? {
      value,
      label: value,
      tone: "neutral",
    }
  );
}

/* ------------------------------ Kelas umum -------------------------------- */

export const inputClass =
  "h-9 w-full rounded-lg border border-adm-line-strong bg-adm-surface px-3 text-sm text-adm-fg shadow-xs outline-none transition-[border-color,box-shadow] placeholder:text-adm-fg-3 hover:border-adm-fg-3/70 focus:border-adm-accent focus:ring-3 focus:ring-adm-accent/15 disabled:cursor-not-allowed disabled:opacity-60";
