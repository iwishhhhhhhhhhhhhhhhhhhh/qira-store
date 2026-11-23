import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const runtime = "nodejs";

const SETUP_MESSAGE =
  "Tabel deduction_rules belum dibuat. Jalankan file supabase/deduction_rules.sql di Supabase SQL Editor.";

type RuleValues = {
  group_name?: string;
  label?: string;
  type?: "percent" | "fixed";
  value?: number;
  selection?: "single" | "multiple";
  sort_order?: number;
  is_active?: boolean;
};

type DbError = { code?: string; message?: string };

function unauthorized() {
  return NextResponse.json(
    { error: "Silakan login sebagai admin." },
    { status: 401 }
  );
}

function isMissingTable(error: DbError | null) {
  return error?.code === "42P01" || error?.code === "PGRST205";
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function parseValues(
  body: Record<string, unknown>,
  requireAll: boolean
): { error: string } | { values: RuleValues } {
  const values: RuleValues = {};

  if (requireAll || body.groupName !== undefined) {
    const groupName =
      typeof body.groupName === "string" ? body.groupName.trim() : "";

    if (!groupName || groupName.length > 50) {
      return { error: "Nama grup wajib diisi (maksimal 50 karakter)." };
    }
    values.group_name = groupName;
  }

  if (requireAll || body.label !== undefined) {
    const label = typeof body.label === "string" ? body.label.trim() : "";

    if (!label || label.length > 100) {
      return { error: "Nama kondisi wajib diisi (maksimal 100 karakter)." };
    }
    values.label = label;
  }

  if (requireAll || body.type !== undefined) {
    if (body.type !== "percent" && body.type !== "fixed") {
      return { error: "Tipe potongan harus persen atau nominal." };
    }
    values.type = body.type;
  }

  if (requireAll || body.value !== undefined) {
    if (
      typeof body.value !== "number" ||
      !Number.isSafeInteger(body.value) ||
      body.value < 0
    ) {
      return { error: "Nilai potongan harus berupa angka bulat 0 atau lebih." };
    }
    values.value = body.value;
  }

  if (requireAll || body.selection !== undefined) {
    if (body.selection !== "single" && body.selection !== "multiple") {
      return { error: "Mode pilihan tidak valid." };
    }
    values.selection = body.selection;
  }

  if (body.sortOrder !== undefined && body.sortOrder !== null) {
    if (
      typeof body.sortOrder !== "number" ||
      !Number.isSafeInteger(body.sortOrder) ||
      body.sortOrder < 0 ||
      body.sortOrder > 100000
    ) {
      return { error: "Urutan harus berupa angka bulat 0 sampai 100000." };
    }
    values.sort_order = body.sortOrder;
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== "boolean") {
      return { error: "Status aturan tidak valid." };
    }
    values.is_active = body.isActive;
  }

  if (values.type === "percent" && (values.value ?? 0) > 100) {
    return { error: "Potongan persen maksimal 100." };
  }

  return { values };
}

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) return unauthorized();

    const { data, error } = await supabaseAdmin
      .from("deduction_rules")
      .select("*")
      .order("sort_order", { ascending: true });

    if (error) {
      if (isMissingTable(error)) {
        return NextResponse.json({ error: SETUP_MESSAGE }, { status: 500 });
      }
      throw error;
    }

    return NextResponse.json({ rules: data ?? [] });
  } catch (error) {
    console.error("Gagal mengambil aturan potongan:", error);

    return NextResponse.json(
      { error: "Gagal mengambil aturan potongan." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) return unauthorized();

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Data tidak valid." },
        { status: 400 }
      );
    }

    const parsed = parseValues(body as Record<string, unknown>, true);

    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const values = parsed.values;

    // Urutan otomatis: taruh di paling akhir jika tidak diisi.
    if (values.sort_order === undefined) {
      const { data: last } = await supabaseAdmin
        .from("deduction_rules")
        .select("sort_order")
        .order("sort_order", { ascending: false })
        .limit(1);

      values.sort_order = (last?.[0]?.sort_order ?? 0) + 10;
    }

    const id =
      slugify(`${values.group_name}-${values.label}`).slice(0, 60) ||
      `rule-${randomUUID().slice(0, 8)}`;

    const { data, error } = await supabaseAdmin
      .from("deduction_rules")
      .insert({ id, ...values, is_active: true })
      .select()
      .single();

    if (error) {
      if (isMissingTable(error)) {
        return NextResponse.json({ error: SETUP_MESSAGE }, { status: 500 });
      }

      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Aturan dengan grup dan nama yang sama sudah ada." },
          { status: 409 }
        );
      }

      throw error;
    }

    return NextResponse.json({ rule: data }, { status: 201 });
  } catch (error) {
    console.error("Gagal menambahkan aturan potongan:", error);

    return NextResponse.json(
      { error: "Gagal menambahkan aturan potongan." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) return unauthorized();

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { error: "Data tidak valid." },
        { status: 400 }
      );
    }

    const record = body as Record<string, unknown>;
    const id = typeof record.id === "string" ? record.id.trim() : "";

    if (!/^[a-z0-9-]+$/.test(id)) {
      return NextResponse.json(
        { error: "ID aturan tidak valid." },
        { status: 400 }
      );
    }

    const parsed = parseValues(record, false);

    if ("error" in parsed) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }

    const { data, error } = await supabaseAdmin
      .from("deduction_rules")
      .update({ ...parsed.values, updated_at: new Date().toISOString() })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Aturan tidak ditemukan." },
          { status: 404 }
        );
      }

      if (error.code === "23514") {
        return NextResponse.json(
          { error: "Nilai tidak valid (persen maksimal 100)." },
          { status: 400 }
        );
      }

      throw error;
    }

    return NextResponse.json({ rule: data });
  } catch (error) {
    console.error("Gagal mengubah aturan potongan:", error);

    return NextResponse.json(
      { error: "Gagal mengubah aturan potongan." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) return unauthorized();

    const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";

    if (!/^[a-z0-9-]+$/.test(id)) {
      return NextResponse.json(
        { error: "ID aturan tidak valid." },
        { status: 400 }
      );
    }

    const { error } = await supabaseAdmin
      .from("deduction_rules")
      .delete()
      .eq("id", id);

    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Gagal menghapus aturan potongan:", error);

    return NextResponse.json(
      { error: "Gagal menghapus aturan potongan." },
      { status: 500 }
    );
  }
}
