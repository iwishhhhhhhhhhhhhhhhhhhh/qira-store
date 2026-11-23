import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const runtime = "nodejs";

const ALLOWED_STATUSES = ["pending", "contacted", "completed", "rejected"];

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: "Silakan login sebagai admin." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("sell_requests")
      .select("*")
      .limit(500);

    if (error) throw error;

    // Urutkan dari yang terbaru jika kolom created_at tersedia.
    const requests = (data ?? []).sort((a, b) =>
      String(b.created_at ?? "").localeCompare(String(a.created_at ?? ""))
    );

    return NextResponse.json({ requests });
  } catch (error) {
    console.error("Gagal mengambil pengajuan:", error);

    return NextResponse.json(
      { error: "Gagal mengambil data pengajuan." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: "Silakan login sebagai admin." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => null);

    const reference =
      body && typeof body.reference === "string" ? body.reference.trim() : "";
    const status =
      body && typeof body.status === "string" ? body.status.trim() : "";

    if (!/^QIRA-[A-Z0-9]{8}$/.test(reference)) {
      return NextResponse.json(
        { error: "Nomor referensi tidak valid." },
        { status: 400 }
      );
    }

    if (!ALLOWED_STATUSES.includes(status)) {
      return NextResponse.json(
        { error: "Status tidak valid." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("sell_requests")
      .update({ status })
      .eq("reference", reference)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ request: data });
  } catch (error) {
    console.error("Gagal mengubah status pengajuan:", error);

    return NextResponse.json(
      { error: "Gagal mengubah status pengajuan." },
      { status: 500 }
    );
  }
}
