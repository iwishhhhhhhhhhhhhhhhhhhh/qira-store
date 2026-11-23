import { randomUUID } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { convertToWebp, ImageError } from "@/lib/convert-to-webp";

export const runtime = "nodejs";

const BUCKET = "gadget-images";

export async function POST(request: NextRequest) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json(
        { error: "Silakan login sebagai admin." },
        { status: 401 }
      );
    }

    const form = await request.formData();
    const file = form.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: "File gambar wajib dipilih." },
        { status: 400 }
      );
    }

    const { buffer, contentType } = await convertToWebp(file);

    // Nama acak: tidak mungkin bentrok dengan file yang sudah ada.
    const path = `models/${randomUUID()}.webp`;

    const { error } = await supabaseAdmin.storage
      .from(BUCKET)
      .upload(path, buffer, {
        contentType,
        cacheControl: "31536000",
        upsert: true,
      });

    if (error) {
      const info = error as unknown as {
        message?: string;
        status?: number | string;
        statusCode?: number | string;
      };

      console.error("Supabase Storage menolak upload:", error);

      return NextResponse.json(
        {
          error: `Penyimpanan menolak file (${
            info.statusCode ?? info.status ?? "?"
          }): ${info.message ?? "tanpa pesan"}`,
        },
        { status: 502 }
      );
    }

    const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path);

    return NextResponse.json({ url: data.publicUrl }, { status: 201 });
  } catch (error) {
    if (error instanceof ImageError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error("Gagal mengunggah gambar:", error);

    const detail =
      process.env.NODE_ENV !== "production" && error instanceof Error
        ? ` (${error.message})`
        : "";

    return NextResponse.json(
      { error: `Gagal mengunggah gambar.${detail}` },
      { status: 500 }
    );
  }
}