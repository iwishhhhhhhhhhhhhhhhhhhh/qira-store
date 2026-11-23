// Rp7.500.000
export const formatRupiah = (value: number) =>
  new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  })
    .format(value)
    .replace(/\s/g, "");

// Rp1,5 jt / Rp500 rb, untuk label yang sempit.
export function formatRupiahShort(value: number) {
  if (value >= 1_000_000) {
    const juta = value / 1_000_000;
    return `Rp${juta.toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  }
  if (value >= 1_000) return `Rp${Math.round(value / 1_000)} rb`;
  return formatRupiah(value);
}

// "iPhone 15" -> "Apple iPhone 15", "Samsung Galaxy S23" tetap apa adanya
export function gadgetTitle(brandName: string, modelName: string) {
  return modelName.toLowerCase().startsWith(brandName.toLowerCase())
    ? modelName
    : `${brandName} ${modelName}`;
}
