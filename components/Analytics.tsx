"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

/*
 * Pencatat kunjungan milik sendiri (tanpa Google Analytics, tanpa cookie).
 * Setiap pindah halaman mengirim 1 catatan ke /api/track, lalu saat halaman
 * ditinggalkan mengirim lama halaman dibuka. Laporannya ada di admin > Traffic.
 */

type Current = { id: string | null; visibleSince: number | null; visibleMs: number };

let current: Current | null = null;
let lastKey = "";
let lastAt = 0;

function readSession() {
  try {
    let sid = sessionStorage.getItem("qira_sid");
    let entry = false;
    if (!sid) {
      sid = crypto.randomUUID().slice(0, 18);
      sessionStorage.setItem("qira_sid", sid);
      entry = true;
      // Asal kunjungan dicatat sekali di awal sesi lalu dipakai untuk semua halaman.
      const params = new URLSearchParams(location.search);
      sessionStorage.setItem(
        "qira_src",
        JSON.stringify({
          referrer: document.referrer || null,
          utm_source: params.get("utm_source"),
          utm_medium: params.get("utm_medium"),
          utm_campaign: params.get("utm_campaign"),
        })
      );
    }
    const source = JSON.parse(sessionStorage.getItem("qira_src") || "{}");
    return { sid, entry, source };
  } catch {
    return { sid: null, entry: true, source: { referrer: document.referrer || null } };
  }
}

function sendLeave() {
  if (!current?.id) return;
  const visible = current.visibleMs + (current.visibleSince ? Date.now() - current.visibleSince : 0);
  const body = JSON.stringify({ type: "leave", id: current.id, duration_ms: visible });
  current = null;
  try {
    navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
  } catch {
    // abaikan
  }
}

export default function Analytics() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const query = searchParams.toString();

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;

    // Cegah catatan ganda (mis. efek dijalankan dua kali saat development).
    const key = `${pathname}?${query}`;
    const now = Date.now();
    if (key === lastKey && now - lastAt < 1500) return;
    lastKey = key;
    lastAt = now;

    sendLeave();
    const view: Current = { id: null, visibleSince: document.visibilityState === "visible" ? now : null, visibleMs: 0 };
    current = view;

    const { sid, entry, source } = readSession();
    const params = new URLSearchParams(query);

    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        path: pathname,
        is_entry: entry,
        session_id: sid,
        referrer: source.referrer ?? null,
        utm_source: source.utm_source ?? null,
        utm_medium: source.utm_medium ?? null,
        utm_campaign: source.utm_campaign ?? null,
        search_query: pathname === "/catalog" ? params.get("q") : null,
        not_found: Boolean(document.querySelector("[data-not-found]")),
      }),
    })
      .then((response) => response.json())
      .then((data: { id: string | null }) => {
        view.id = data.id;
      })
      .catch(() => {
        // Statistik tidak boleh mengganggu pengunjung.
      });
  }, [pathname, query]);

  // Hitung hanya waktu saat tab benar-benar dilihat; kirim saat tab ditutup.
  useEffect(() => {
    function onVisibility() {
      if (!current) return;
      if (document.visibilityState === "hidden") {
        if (current.visibleSince) current.visibleMs += Date.now() - current.visibleSince;
        current.visibleSince = null;
      } else {
        current.visibleSince = Date.now();
      }
    }
    window.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", sendLeave);
    return () => {
      window.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", sendLeave);
    };
  }, []);

  return null;
}
