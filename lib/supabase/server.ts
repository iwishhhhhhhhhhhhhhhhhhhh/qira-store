import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/*
 * Klien Supabase untuk Server Component, Route Handler, dan Server Action.
 * Sesi login user dibaca dari cookie (bukan secret key), jadi hanya bisa
 * melakukan apa yang boleh dilakukan user itu sendiri.
 * Buat baru di setiap request — jangan disimpan di variabel global.
 */
export async function createSupabaseServer() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
          } catch {
            // Dipanggil dari Server Component (cookie tidak bisa diubah di sana).
            // Aman diabaikan: proxy.ts sudah memperbarui sesi di setiap request.
          }
        },
      },
    }
  );
}

/** User yang sedang login (sudah diverifikasi ke server Supabase), atau null. */
export async function getCurrentUser() {
  const supabase = await createSupabaseServer();
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return data.user;
}
