import type { Metadata } from "next";
import Navbar from "@/components/Navbar";
import PageTransition from "@/components/PageTransition";
import { safeNext } from "@/lib/auth-redirect";
import ResetForm from "./ResetForm";

export const metadata: Metadata = {
  title: "Lupa password | Qira Store",
  robots: { index: false },
};

type PageProps = {
  searchParams: Promise<{ next?: string | string[] }>;
};

export default async function ForgotPasswordPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const raw = Array.isArray(params.next) ? params.next[0] : params.next;
  const next = safeNext(raw);

  return (
    <PageTransition>
      <main className="min-h-screen bg-paper text-body">
        <Navbar />
        <div className="mx-auto max-w-[520px] px-4 pb-20 pt-8 sm:px-6 md:pt-12">
          <section className="rise-in rounded-2xl border border-line bg-white p-6 sm:p-10">
            <ResetForm next={next} />
          </section>
        </div>
      </main>
    </PageTransition>
  );
}
