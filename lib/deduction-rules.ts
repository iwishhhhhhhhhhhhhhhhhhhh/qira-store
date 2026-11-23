import { supabaseAdmin } from "@/lib/supabase-admin";
import type { DeductionRule } from "@/lib/price-calculator";

// Aturan potongan yang aktif, dibaca langsung dari tabel deduction_rules.
// Jika database gagal dibaca, daftar dikembalikan kosong (tidak ada data cadangan).
export async function getActiveDeductionRules(): Promise<{
  rules: DeductionRule[];
  ok: boolean;
}> {
  try {
    const { data, error } = await supabaseAdmin
      .from("deduction_rules")
      .select("id, group_name, label, type, value, selection, is_active, sort_order")
      .eq("is_active", true)
      .order("sort_order", { ascending: true });

    if (error) throw error;

    return { rules: (data ?? []) as DeductionRule[], ok: true };
  } catch (error) {
    console.error("Gagal mengambil aturan potongan:", error);
    return { rules: [], ok: false };
  }
}
