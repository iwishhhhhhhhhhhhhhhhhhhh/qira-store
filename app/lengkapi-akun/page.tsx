import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import Navbar from "@/components/Navbar";
import PageTransition from "@/components/PageTransition";
import { getCurrentUser } from "@/lib/supabase/server";
import { loginHref, safeNext } from "@/lib/auth-redirect";
import { getProfile } from "@/lib/account";
import CompleteForm from "./CompleteForm";

export const metadata: Metadata = {
  title: "Lengkapi akun | Qira Store",
  robots: { index: false },
};

type PageProps = {
  searchParams: Promise<{ next?: string | string[]; baru?: string | string[] }>;
};

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

// Usulan username dari email: "budi.santoso99@gmail.com" -> "budi.santoso99".
function suggestUsername(email: string) {
  return email
    .split("@")[0]
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, "")
    .replace(/^[._]+|[._]+$/g, "")
    .slice(0, 20);
}

export default async function CompleteAccountPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const next = safeNext(first(params.next));

  const user = await getCurrentUser();
  if (!user) redirect(loginHref(next));
  if (await getProfile(user.id)) redirect(next);

  const meta = user.user_metadata ?? {};
  const email = user.email ?? "";
  const name = String(meta.full_name ?? meta.name ?? "").slice(0, 100);
  const avatar = typeof meta.avatar_url === "string" ? meta.avatar_url : null;

  return (
    <PageTransition>
      <main className="min-h-screen bg-paper text-body">
        <Navbar />

        <div className="mx-auto max-w-[560px] px-4 pb-20 pt-8 sm:px-6 md:pt-12">
          {/* Langkah */}
          <ol className="mb-6 flex items-center gap-3 text-[13px] font-semibold">
            <li className="flex items-center gap-2 text-success">
              <span className="grid h-6 w-6 place-content-center rounded-full bg-success-tint">
                <Check size={14} strokeWidth={3} />
              </span>
              Akun Google
            </li>
            <li aria-hidden className="h-px flex-1 bg-line" />
            <li className="flex items-center gap-2 text-ink">
              <span className="grid h-6 w-6 place-content-center rounded-full bg-brand text-white">2</span>
              Username & password
            </li>
          </ol>

          <section className="rise-in rounded-2xl border border-line bg-white p-6 sm:p-10">
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.025em] text-ink">Lengkapi akunmu</h1>
            <p className="mt-2 text-muted">
              Buat username dan password supaya berikutnya kamu bisa masuk dengan Google atau dengan password sendiri.
            </p>

            {first(params.baru) === "1" && (
              <div className="mt-5 rounded-[10px] border border-sky bg-sky-tint px-4 py-3 text-sm text-sky-ink">
                Akun Google ini belum terdaftar di Qira Store. Lengkapi data di bawah untuk membuat akun baru.
              </div>
            )}

            <CompleteForm next={next} email={email} initialName={name} initialUsername={suggestUsername(email)} avatar={avatar} />
          </section>
        </div>
      </main>
    </PageTransition>
  );
}
