import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminAuthenticated } from "@/lib/admin-auth";

export const runtime = "nodejs";

const BUCKET = "gadget-images";
const IMAGE_PREFIX = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/${BUCKET}/`;

// Hanya terima gambar dari bucket kita sendiri.
function isValidImageUrl(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.startsWith(IMAGE_PREFIX) &&
    value.length < 500
  );
}

// "https://.../gadget-images/models/abc.webp" -> "models/abc.webp"
function imagePathFromUrl(url: string | null | undefined): string | null {
  if (!url || !url.startsWith(IMAGE_PREFIX)) return null;

  const path = decodeURIComponent(
    url.slice(IMAGE_PREFIX.length).split("?")[0]
  );

  if (!path || path.includes("..")) return null;
  return path;
}

// Hapus file foto dari Storage, kecuali masih dipakai baris lain.
async function removeImageIfUnused(url: string | null | undefined) {
  const path = imagePathFromUrl(url);
  if (!path || !url) return false;

  try {
    const { count, error: countError } = await supabaseAdmin
      .from("gadget_models")
      .select("id", { count: "exact", head: true })
      .eq("image_url", url);

    if (countError) throw countError;
    if ((count ?? 0) > 0) return false; // masih dipakai model lain

    const { error } = await supabaseAdmin.storage.from(BUCKET).remove([path]);
    if (error) throw error;

    return true;
  } catch (error) {
    console.error("Gagal menghapus foto dari storage:", error);
    return false;
  }
}

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: "Silakan login sebagai admin." },
        { status: 401 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("gadget_models")
      .select("*")
      .order("brand", { ascending: true })
      .order("name", { ascending: true });

    if (error) throw error;

    return NextResponse.json({ gadgets: data });
  } catch (error) {
    console.error("Gagal mengambil gadget:", error);

    return NextResponse.json(
      { error: "Gagal mengambil data gadget." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: "Silakan login sebagai admin." },
        { status: 401 }
      );
    }

    const body = await request.json();

    const brand = typeof body.brand === "string" ? body.brand.trim() : "";
    const name = typeof body.name === "string" ? body.name.trim() : "";
    const id =
      typeof body.id === "string" ? body.id.trim().toLowerCase() : "";
    const basePrice = body.basePrice;

    if (
      !brand ||
      !name ||
      !/^[a-z0-9-]+$/.test(id) ||
      !Number.isSafeInteger(basePrice) ||
      basePrice < 0
    ) {
      return NextResponse.json(
        { error: "Merek, nama, ID, atau harga tidak valid." },
        { status: 400 }
      );
    }

    if (body.imageUrl !== undefined && !isValidImageUrl(body.imageUrl)) {
      return NextResponse.json(
        { error: "Alamat gambar tidak valid." },
        { status: 400 }
      );
    }

    const { data, error } = await supabaseAdmin
      .from("gadget_models")
      .insert({
        id,
        brand,
        name,
        base_price: basePrice,
        image_url: body.imageUrl ?? null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "ID gadget sudah digunakan." },
          { status: 409 }
        );
      }

      throw error;
    }

    return NextResponse.json({ gadget: data }, { status: 201 });
  } catch (error) {
    console.error("Gagal menambahkan gadget:", error);

    return NextResponse.json(
      { error: "Gagal menambahkan gadget." },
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

    const body = await request.json();

    const id = typeof body.id === "string" ? body.id.trim() : "";

    if (!id) {
      return NextResponse.json(
        { error: "ID gadget wajib diisi." },
        { status: 400 }
      );
    }

    const updates: {
      brand?: string;
      name?: string;
      base_price?: number;
      is_active?: boolean;
      image_url?: string | null;
      updated_at: string;
    } = {
      updated_at: new Date().toISOString(),
    };

    if (body.brand !== undefined) {
      if (typeof body.brand !== "string" || !body.brand.trim()) {
        return NextResponse.json(
          { error: "Merek tidak valid." },
          { status: 400 }
        );
      }
      updates.brand = body.brand.trim();
    }

    if (body.name !== undefined) {
      if (typeof body.name !== "string" || !body.name.trim()) {
        return NextResponse.json(
          { error: "Nama model tidak valid." },
          { status: 400 }
        );
      }
      updates.name = body.name.trim();
    }

    if (body.basePrice !== undefined) {
      if (!Number.isSafeInteger(body.basePrice) || body.basePrice < 0) {
        return NextResponse.json(
          { error: "Harga tidak valid." },
          { status: 400 }
        );
      }
      updates.base_price = body.basePrice;
    }

    if (body.isActive !== undefined) {
      if (typeof body.isActive !== "boolean") {
        return NextResponse.json(
          { error: "Status gadget tidak valid." },
          { status: 400 }
        );
      }
      updates.is_active = body.isActive;
    }

    // Simpan alamat foto lama supaya bisa dibersihkan setelah diganti.
    let oldImageUrl: string | null = null;

    if (body.imageUrl !== undefined) {
      if (body.imageUrl !== null && !isValidImageUrl(body.imageUrl)) {
        return NextResponse.json(
          { error: "Alamat gambar tidak valid." },
          { status: 400 }
        );
      }

      const { data: current } = await supabaseAdmin
        .from("gadget_models")
        .select("image_url")
        .eq("id", id)
        .maybeSingle();

      oldImageUrl = current?.image_url ?? null;
      updates.image_url = body.imageUrl;
    }

    const { data, error } = await supabaseAdmin
      .from("gadget_models")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) throw error;

    // Foto diganti -> hapus file foto lama dari Storage.
    if (oldImageUrl && oldImageUrl !== data.image_url) {
      await removeImageIfUnused(oldImageUrl);
    }

    return NextResponse.json({ gadget: data });
  } catch (error) {
    console.error("Gagal mengubah gadget:", error);

    return NextResponse.json(
      { error: "Gagal mengubah gadget." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: "Silakan login sebagai admin." },
        { status: 401 }
      );
    }

    const body = await request.json().catch(() => ({}));
    const id = typeof body.id === "string" ? body.id.trim() : "";

    if (!id) {
      return NextResponse.json(
        { error: "ID gadget wajib diisi." },
        { status: 400 }
      );
    }

    const { data: existing, error: findError } = await supabaseAdmin
      .from("gadget_models")
      .select("id, image_url")
      .eq("id", id)
      .maybeSingle();

    if (findError) throw findError;

    if (!existing) {
      return NextResponse.json(
        { error: "Model gadget tidak ditemukan." },
        { status: 404 }
      );
    }

    const { error } = await supabaseAdmin
      .from("gadget_models")
      .delete()
      .eq("id", id);

    if (error) throw error;

    // Baris sudah terhapus -> hapus juga file fotonya dari Storage.
    const hadImage = Boolean(existing.image_url);
    const imageDeleted = hadImage
      ? await removeImageIfUnused(existing.image_url)
      : false;

    return NextResponse.json({ success: true, hadImage, imageDeleted });
  } catch (error) {
    console.error("Gagal menghapus gadget:", error);

    return NextResponse.json(
      { error: "Gagal menghapus gadget." },
      { status: 500 }
    );
  }
}