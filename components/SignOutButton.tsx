"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, LogOut } from "lucide-react";
import { createSupabaseBrowser } from "@/lib/supabase/client";

export default function SignOutButton({ className = "" }: { className?: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function signOut() {
    setBusy(true);
    await createSupabaseBrowser().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  return (
    <button
      type="button"
      onClick={signOut}
      disabled={busy}
      className={`inline-flex shrink-0 items-center justify-center gap-2 rounded-[10px] border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink enabled:active:scale-[0.98] disabled:opacity-70 ${className}`}
    >
      {busy ? <LoaderCircle size={16} className="motion-safe:animate-spin" aria-hidden /> : <LogOut size={16} aria-hidden />}
      Keluar
    </button>
  );
}
