import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/*
 * Memperbarui sesi login user (token Supabase) sebelum halaman dirender,
 * supaya user tidak tiba-tiba "keluar" saat tokennya kedaluwarsa.
 * Halaman yang wajib login tetap memeriksa sendiri (lihat getCurrentUser).
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet, headers) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
          // Respons yang membawa cookie sesi tidak boleh di-cache.
          Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
        },
      },
    }
  );

  await supabase.auth.getClaims();

  return response;
}

export const config = {
  // Lewati file statis, gambar, dan dashboard admin (punya login sendiri).
  matcher: ["/((?!_next/static|_next/image|favicon.ico|admin|api/admin|api/track|api/health|sitemap.xml|robots.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
