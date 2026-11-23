import { NextResponse } from "next/server";
import { getActiveDeductionRules } from "@/lib/deduction-rules";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Publik: dipakai halaman /survey untuk menampilkan pilihan kondisi gadget.
// Hanya aturan yang aktif yang dikirim.
export async function GET() {
  const { rules, ok } = await getActiveDeductionRules();
  if (!ok) {
    return NextResponse.json({ error: "Aturan potongan gagal dimuat.", rules: [] }, { status: 503 });
  }
  return NextResponse.json({ rules });
}
