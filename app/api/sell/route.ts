
import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { getCurrentUser } from "@/lib/supabase/server";
import { getProfile } from "@/lib/account";
import { allow } from "@/lib/rate-limit";
import { getGadgetCatalog } from "@/lib/gadget-catalog";
import { getActiveDeductionRules } from "@/lib/deduction-rules";
import {
  STORAGE_OPTIONS,
  calculateBreakdown,
} from "@/lib/price-calculator";

export const runtime = "nodejs";

function badRequest(message: string) {
  return NextResponse.json({ error: message }, { status: 400 });
}

export async function POST(request: Request) {
  try {
    // Pengajuan selalu terikat ke akun, supaya user bisa memantau statusnya.
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json(
        { error: "Sesi login kamu sudah berakhir. Silakan masuk lagi." },
        { status: 401 }
      );
    }

    if (!(await getProfile(user.id))) {
      return NextResponse.json(
        { error: "Lengkapi akunmu (username & password) dulu sebelum mengajukan." },
        { status: 403 }
      );
    }

    if (!(await allow("sellUser", user.id))) {
      return NextResponse.json(
        { error: "Terlalu banyak pengajuan dalam waktu singkat. Coba lagi nanti." },
        { status: 429 }
      );
    }

    const body = await request.json();

    const name = String(body.name ?? "").trim();
    const phone = String(body.phone ?? "").trim();
    const address = String(body.address ?? "").trim();
    const notes = String(body.notes ?? "").trim();
    const modelId = String(body.modelId ?? "").trim().toLowerCase();
    const storage = String(body.storage ?? "").trim().toUpperCase();
    const conditions: unknown = body.conditions ?? [];

    if (!name || !phone || !address || !modelId || !storage) {
      return badRequest("Mohon lengkapi semua data wajib.");
    }

    if (
      name.length > 100 ||
      phone.length > 25 ||
      address.length > 1000 ||
      notes.length > 2000 ||
      modelId.length > 100
    ) {
      return badRequest("Ada data yang melebihi batas panjang.");
    }

    if (!STORAGE_OPTIONS.includes(storage)) {
      return badRequest("Pilihan penyimpanan tidak valid.");
    }

    if (
      !Array.isArray(conditions) ||
      conditions.length > 50 ||
      !conditions.every((id) => typeof id === "string")
    ) {
      return badRequest("Pilihan kondisi tidak valid.");
    }

    // Harga TIDAK diambil dari browser. Dihitung ulang di server dari
    // katalog dan aturan potongan yang berlaku saat ini.
    const catalog = await getGadgetCatalog();
    let found: { brandName: string; modelName: string; basePrice: number } | null =
      null;

    for (const brand of catalog) {
      const model = brand.models.find((item) => item.id === modelId);
      if (model) {
        found = {
          brandName: brand.name,
          modelName: model.name,
          basePrice: model.basePrice,
        };
        break;
      }
    }

    if (!found) {
      return badRequest("Model tidak ditemukan atau sudah tidak tersedia.");
    }

    const { rules, ok: rulesOk } = await getActiveDeductionRules();
    if (!rulesOk) {
      return NextResponse.json(
        { error: "Aturan harga sedang tidak bisa dimuat. Silakan coba lagi." },
        { status: 503 }
      );
    }
    const selectedIds = new Set(conditions as string[]);
    const selectedRules = rules.filter((rule) => selectedIds.has(rule.id));

    if (selectedRules.length !== selectedIds.size) {
      return badRequest(
        "Pilihan kondisi sudah berubah. Silakan ulangi cek harga."
      );
    }

    // Grup "single" hanya boleh satu pilihan.
    const singleGroups = new Set<string>();
    for (const rule of selectedRules) {
      if (rule.selection !== "single") continue;
      if (singleGroups.has(rule.group_name)) {
        return badRequest("Pilihan kondisi tidak valid.");
      }
      singleGroups.add(rule.group_name);
    }

    const breakdown = calculateBreakdown({
      storage,
      deductions: selectedRules,
      basePrice: found.basePrice,
    });

    if (!breakdown || breakdown.total <= 0) {
      return badRequest("Estimasi harga tidak dapat dihitung.");
    }

    const reference =
      "QIRA-" +
      randomUUID().replace(/-/g, "").slice(0, 8).toUpperCase();

    const { error } = await supabaseAdmin
      .from("sell_requests")
      .insert({
        reference,
        customer_name: name,
        whatsapp: phone,
        address,
        notes: notes || null,
        brand: found.brandName,
        model: found.modelName,
        storage,
        estimated_price: breakdown.total,
        status: "pending",
        user_id: user.id,
      });

    if (error) {
      console.error("Supabase insert error:", error);

      return NextResponse.json(
        { error: "Pengajuan gagal disimpan. Silakan coba lagi." },
        { status: 500 }
      );
    }

    return NextResponse.json(
      {
        success: true,
        reference,
        price: breakdown.total,
        message: "Pengajuan berhasil disimpan.",
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Sell API error:", error);

    return badRequest("Permintaan tidak valid.");
  }
}
