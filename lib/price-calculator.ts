/* ------------------------------------------------------------------ */
/*  Aturan potongan harga                                              */
/* ------------------------------------------------------------------ */
export type DeductionType = "percent" | "fixed";
export type DeductionSelection = "single" | "multiple";

export interface DeductionRule {
  id: string;
  group_name: string;
  label: string;
  type: DeductionType;
  value: number;
  selection: DeductionSelection;
  is_active: boolean;
  sort_order: number;
}

export interface DeductionGroup {
  name: string;
  mode: DeductionSelection;
  rules: DeductionRule[];
}

// Mengelompokkan aturan berdasarkan group_name, terurut menurut sort_order.
// Mode grup mengikuti aturan pertama di grup tersebut.
export function groupDeductionRules(rules: DeductionRule[]): DeductionGroup[] {
  const byGroup = new Map<string, DeductionRule[]>();

  for (const rule of rules) {
    const list = byGroup.get(rule.group_name) ?? [];
    list.push(rule);
    byGroup.set(rule.group_name, list);
  }

  const groups = Array.from(byGroup, ([name, list]) => {
    const sorted = [...list].sort(
      (a, b) => a.sort_order - b.sort_order || a.label.localeCompare(b.label)
    );

    return { name, mode: sorted[0].selection, rules: sorted };
  });

  return groups.sort(
    (a, b) =>
      a.rules[0].sort_order - b.rules[0].sort_order ||
      a.name.localeCompare(b.name)
  );
}

/* ------------------------------------------------------------------ */
/*  Kalkulator harga                                                   */
/* ------------------------------------------------------------------ */

// Pilihan memori yang ditampilkan ke pelanggan (128GB = harga dasar).
export const STORAGE_OPTIONS: string[] = ["128GB", "256GB", "512GB", "1TB"];

// "256GB" -> "256 GB"
export function formatStorage(value: string) {
  return value.replace(
    /^(\d+)\s*(GB|TB)$/i,
    (_, amount: string, unit: string) => `${amount} ${unit.toUpperCase()}`
  );
}

const storageAdjustments: Record<string, number> = {
  "256GB": 500000,
  "512GB": 1000000,
  "1TB": 1500000,
};

// Tambahan harga untuk satu pilihan memori (0 untuk 128GB).
export function getStorageAdjustment(storage: string): number {
  return storageAdjustments[storage] ?? 0;
}

export interface DeductionLine {
  id: string;
  label: string;
  group_name: string;
  type: DeductionType;
  value: number;
  amount: number;
}

export interface PriceBreakdown {
  basePrice: number;
  storageAdjustment: number;
  subtotal: number;
  deductions: DeductionLine[];
  total: number;
}

type PriceOptions = {
  storage: string;
  deductions: DeductionRule[];
  // Harga dasar model dari database (tabel gadget_models).
  basePrice: number;
};

// Rumus:
//   subtotal = harga dasar model + tambahan storage
//   potongan persen  = subtotal x persen
//   potongan nominal = nilai rupiah langsung
//   total = subtotal - semua potongan (minimal 0)
// Mengembalikan null jika model belum punya harga dasar.
export function calculateBreakdown({
  storage,
  deductions,
  basePrice,
}: PriceOptions): PriceBreakdown | null {
  if (!basePrice) return null;

  const storageAdjustment = storageAdjustments[storage] ?? 0;
  const subtotal = basePrice + storageAdjustment;

  const lines: DeductionLine[] = deductions.map((rule) => ({
    id: rule.id,
    label: rule.label,
    group_name: rule.group_name,
    type: rule.type,
    value: rule.value,
    amount:
      rule.type === "percent"
        ? Math.round((subtotal * rule.value) / 100)
        : rule.value,
  }));

  const totalDeduction = lines.reduce((sum, line) => sum + line.amount, 0);

  return {
    basePrice,
    storageAdjustment,
    subtotal,
    deductions: lines,
    total: Math.max(0, subtotal - totalDeduction),
  };
}

// Harga tertinggi untuk sebuah model: harga dasar + tambahan memori terbesar,
// tanpa potongan kondisi. Dipakai katalog untuk tulisan "hingga ...".
export function getMaxPriceFromBase(basePrice: number): number {
  return basePrice + Math.max(0, ...Object.values(storageAdjustments));
}
