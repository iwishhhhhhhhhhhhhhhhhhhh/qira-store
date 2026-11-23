
import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import {
  COOKIE_NAME,
  SESSION_DURATION,
  AdminSessionStoreError,
  createAdminToken,
} from "@/lib/admin-auth";
import { TOO_MANY, allow, clientIp } from "@/lib/rate-limit";

export const runtime = "nodejs";

function safeCompare(input: string, expected: string) {
  const a = Buffer.from(input);
  const b = Buffer.from(expected);

  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(request: NextRequest) {
  try {
    const username = process.env.ADMIN_DASHBOARD_USERNAME;
    const password = process.env.ADMIN_DASHBOARD_PASSWORD;

    if (!username || !password) {
      return NextResponse.json(
        { error: "Konfigurasi login admin belum lengkap." },
        { status: 500 }
      );
    }

    // Maksimal 5 percobaan per 15 menit dari satu alamat.
    if (!(await allow("adminLoginIp", clientIp(request)))) {
      return NextResponse.json({ error: TOO_MANY }, { status: 429 });
    }

    const body = await request.json().catch(() => null);

    if (
      !body ||
      typeof body.username !== "string" ||
      typeof body.password !== "string" ||
      body.username.length > 200 ||
      body.password.length > 1024
    ) {
      return NextResponse.json(
        { error: "Username atau password tidak valid." },
        { status: 400 }
      );
    }

    const validUsername = safeCompare(body.username, username);
    const validPassword = safeCompare(body.password, password);

    if (!validUsername || !validPassword) {
      return NextResponse.json(
        { error: "Username atau password salah." },
        { status: 401 }
      );
    }

    let token: string;
    try {
      token = await createAdminToken();
    } catch (error) {
      if (error instanceof AdminSessionStoreError) {
        console.error(error.message);
        return NextResponse.json(
          { error: "Login admin belum siap: jalankan supabase/security.sql di Supabase." },
          { status: 503 }
        );
      }
      throw error;
    }

    const response = NextResponse.json({ success: true });

    response.cookies.set(COOKIE_NAME, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: "/",
      maxAge: SESSION_DURATION,
    });

    return response;
  } catch (error) {
    console.error("Admin login error:", error);

    return NextResponse.json(
      { error: "Login gagal karena kesalahan server." },
      { status: 500 }
    );
  }
}
