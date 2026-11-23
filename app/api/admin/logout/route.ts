import { NextResponse, type NextRequest } from "next/server";
import { COOKIE_NAME, revokeAdminSession } from "@/lib/admin-auth";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  // Matikan sesinya di database, bukan hanya hapus cookie di browser ini.
  await revokeAdminSession(request.cookies.get(COOKIE_NAME)?.value);

  const response = NextResponse.json({ success: true });

  response.cookies.set(COOKIE_NAME, "", {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: 0,
  });

  return response;
}
