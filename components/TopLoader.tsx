"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/*
 * Bar loading tipis di atas layar saat pindah halaman.
 * - Mulai otomatis saat user mengklik link internal atau mengirim form GET.
 * - Untuk router.push() dari tombol, panggil startTopLoader() sebelum push.
 * - Selesai saat alamat halaman (path + query) berubah.
 */

const START_EVENT = "qira:toploader-start";

function currentUrl() {
  return location.pathname + location.search;
}

// href: tujuan navigasi; jika sama dengan halaman sekarang, loading tidak dimulai.
export function startTopLoader(href?: string) {
  if (href) {
    const url = new URL(href, location.href);
    if (url.pathname + url.search === currentUrl()) return;
  }
  window.dispatchEvent(new Event(START_EVENT));
}

function Bar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const barRef = useRef<HTMLDivElement>(null);
  const finishRef = useRef<() => void>(() => {});

  useEffect(() => {
    const bar = barRef.current;
    if (!bar) return;

    let active = false;
    let value = 0;
    let trickle: number | undefined;
    let safety: number | undefined;
    let hide: number | undefined;

    const set = (next: number) => {
      value = next;
      bar.style.transform = `scaleX(${next})`;
    };

    const start = () => {
      if (active) return;
      active = true;
      // Tanda bahwa user sudah berpindah halaman: animasi pembuka hero (.intro)
      // tidak diputar lagi, cukup transisi halaman (lihat globals.css).
      document.documentElement.dataset.navigated = "";
      window.clearTimeout(hide);
      bar.style.transition = "none";
      bar.style.opacity = "1";
      set(0);
      // paksa reflow supaya animasi mulai dari 0
      void bar.offsetWidth;
      bar.style.transition = "transform 300ms ease-out, opacity 300ms ease";
      set(0.15);
      // makin lama makin pelan, tidak pernah sampai 100% sebelum selesai
      trickle = window.setInterval(() => set(value + (0.92 - value) * 0.1), 250);
      safety = window.setTimeout(finish, 12000);
    };

    const finish = () => {
      if (!active) return;
      active = false;
      window.clearInterval(trickle);
      window.clearTimeout(safety);
      set(1);
      hide = window.setTimeout(() => {
        bar.style.opacity = "0";
      }, 250);
    };

    finishRef.current = finish;

    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = (event.target as Element | null)?.closest?.("a");
      if (!link || !link.href || link.target === "_blank" || link.hasAttribute("download")) return;

      const url = new URL(link.href, location.href);
      if (url.origin !== location.origin) return;
      // Hanya pindah anchor (#faq) atau ke halaman yang sama -> tidak perlu loading.
      if (url.pathname + url.search === currentUrl()) return;

      start();
    };

    const onSubmit = (event: SubmitEvent) => {
      const form = event.target as HTMLFormElement;
      if (event.defaultPrevented) return;
      if ((form.method || "get").toLowerCase() !== "get" || !form.getAttribute("action")) return;
      start();
    };

    document.addEventListener("click", onClick, true);
    document.addEventListener("submit", onSubmit);
    window.addEventListener(START_EVENT, start);

    return () => {
      document.removeEventListener("click", onClick, true);
      document.removeEventListener("submit", onSubmit);
      window.removeEventListener(START_EVENT, start);
      window.clearInterval(trickle);
      window.clearTimeout(safety);
      window.clearTimeout(hide);
    };
  }, []);

  // Alamat berubah -> halaman baru sudah tampil.
  useEffect(() => {
    finishRef.current();
  }, [pathname, searchParams]);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[100] h-[3px]"
    >
      <div
        ref={barRef}
        style={{ transform: "scaleX(0)", opacity: 0 }}
        className="h-full origin-left bg-brand-bright shadow-[0_0_10px_rgba(241,107,52,0.7),0_0_4px_rgba(241,107,52,0.6)]"
      />
    </div>
  );
}

export default function TopLoader() {
  return (
    <Suspense fallback={null}>
      <Bar />
    </Suspense>
  );
}
