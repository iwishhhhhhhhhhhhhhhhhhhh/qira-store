import { createBrowserClient } from "@supabase/ssr";

/* Klien Supabase untuk komponen di browser ("use client"). */
export function createSupabaseBrowser() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!
  );
}
