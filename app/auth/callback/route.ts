import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServer } from "@/lib/supabase/server";
import { safeNext } from "@/lib/auth-redirect";
import { completeAccountHref, getProfile } from "@/lib/account";

/*
 * Google mengembalikan user ke sini dengan ?code=...  Kode ditukar menjadi
 * sesi (cookie). Akun yang belum punya username & password diarahkan ke
 * /lengkapi-akun dulu; akun lengkap langsung ke halaman tujuan (?next=...).
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const next = safeNext(searchParams.get("next"));
  const mode = searchParams.get("mode") === "daftar" ? "daftar" : "masuk";
  const code = searchParams.get("code");

  if (code) {
    const supabase = await createSupabaseServer();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error && data.user) {
      const profile = await getProfile(data.user.id);
      if (profile) return NextResponse.redirect(new URL(next, origin));

      const complete = new URL(completeAccountHref(next), origin);
      // Pilih "Masuk" padahal belum punya akun: beri tahu di form lengkapi akun.
      if (mode === "masuk") complete.searchParams.set("baru", "1");
      return NextResponse.redirect(complete);
    }
    console.error("Gagal login dengan Google:", error?.message);
  }

  const back = new URL(mode === "daftar" ? "/daftar" : "/masuk", origin);
  back.searchParams.set("next", next);
  back.searchParams.set("error", "google");
  return NextResponse.redirect(back);
}
