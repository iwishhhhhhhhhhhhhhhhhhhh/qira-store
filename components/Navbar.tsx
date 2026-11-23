"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, ReceiptText, Search, UserRound, X } from "lucide-react";
import Logo from "@/components/Logo";
import { startTopLoader } from "@/components/TopLoader";
import { createSupabaseBrowser } from "@/lib/supabase/client";

// Sudah login atau belum (null = belum diketahui, supaya tombol tidak berkedip).
// Hanya untuk tampilan menu; halaman yang butuh login memeriksa sendiri di server.
function useSignedIn() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);

  useEffect(() => {
    const supabase = createSupabaseBrowser();
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_event, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);

  return signedIn;
}

const navigation = [
  { name: "Jual HP", href: "/catalog" },
  { name: "Cara Kerja", href: "/#cara-kerja" },
  { name: "Potongan Harga", href: "/#potongan-harga" },
  { name: "FAQ", href: "/#faq" },
];

// Halaman alur jual (katalog, pilih memori, kondisi, data diri) menandai menu "Jual HP".
const SELL_FLOW = ["/catalog", "/gadget", "/survey", "/sell"];

export default function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const [query, setQuery] = useState("");
  // Menu HP terbuka hanya di halaman tempat ia dibuka, jadi otomatis tertutup saat pindah halaman.
  const [menuPath, setMenuPath] = useState<string | null>(null);
  const menuOpen = menuPath === pathname;
  const setMenuOpen = (open: boolean) => setMenuPath(open ? pathname : null);

  const inSellFlow = SELL_FLOW.some((path) => pathname.startsWith(path));
  const signedIn = useSignedIn();
  const account = signedIn
    ? { href: "/transaksi", label: "Transaksi saya", icon: ReceiptText }
    : { href: pathname === "/masuk" ? "/masuk" : "/masuk?next=/transaksi", label: "Masuk", icon: UserRound };

  function handleSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const value = query.trim();
    const href = value ? `/catalog?q=${encodeURIComponent(value)}` : "/catalog";
    startTopLoader(href);
    router.push(href);
  }

  const searchForm = (
    <form onSubmit={handleSearch} role="search" className="relative min-w-0 flex-1">
      <Search
        size={18}
        className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-faint"
      />
      <input
        type="search"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Cari model atau merek HP"
        aria-label="Cari model HP"
        className="h-11 w-full rounded-[10px] border border-line bg-paper pl-10 pr-4 text-[15px] text-ink outline-none transition placeholder:text-faint focus:border-brand focus:bg-white focus:ring-4 focus:ring-brand-tint"
      />
    </form>
  );

  return (
    // site-header: tetap diam saat pindah halaman & dapat bayangan saat digulir (globals.css)
    <header className="site-header sticky top-0 z-50 w-full bg-white" style={{ viewTransitionName: "site-header" }}>
      <div className="border-b border-line">
        <div className="mx-auto flex h-[68px] max-w-[1200px] items-center gap-6 px-4 sm:px-6 lg:gap-10 xl:px-0">
          <Logo />

          <nav aria-label="Menu utama" className="hidden items-center gap-7 lg:flex">
            {navigation.map((item) => {
              const active = item.href === "/catalog" && inSellFlow;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`text-[15px] transition-colors ${
                    active ? "font-semibold text-ink" : "font-medium text-muted hover:text-ink"
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </nav>

          <div className="hidden flex-1 md:flex">{searchForm}</div>

          {/* Akun: "Masuk" atau "Transaksi saya" */}
          <div className="hidden min-w-10 justify-end md:flex">
            {signedIn !== null && (
              <Link
                href={account.href}
                aria-current={pathname === account.href ? "page" : undefined}
                className="fade-in inline-flex items-center gap-2 rounded-[10px] px-2 py-2.5 text-[15px] font-semibold text-ink transition-colors hover:text-brand"
              >
                <account.icon size={18} aria-hidden />
                {/* Layar sedang: ikon saja supaya kolom cari tetap lega. */}
                <span className="hidden xl:inline">{account.label}</span>
                <span className="sr-only xl:hidden">{account.label}</span>
              </Link>
            )}
          </div>

          <Link
            href="/catalog"
            className="ml-auto hidden shrink-0 rounded-[10px] bg-brand px-[18px] py-[11px] text-[15px] font-semibold text-white transition hover:bg-brand-dark active:scale-[0.98] md:ml-0 md:inline-flex"
          >
            Cek Harga
          </Link>

          {/* Akun di HP: ikon di samping tombol menu */}
          <div className="-mr-3 ml-auto flex h-10 w-10 md:hidden">
            {signedIn !== null && (
              <Link
                href={account.href}
                aria-label={account.label}
                className="fade-in flex h-10 w-10 items-center justify-center rounded-[10px] text-ink transition active:scale-95"
              >
                <account.icon size={20} aria-hidden />
              </Link>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            aria-expanded={menuOpen}
            aria-controls="menu-mobile"
            aria-label={menuOpen ? "Tutup menu" : "Buka menu"}
            className="relative flex h-10 w-10 items-center justify-center rounded-[10px] border border-line text-ink transition active:scale-95 lg:hidden md:ml-0"
          >
            <AnimatePresence initial={false}>
              <motion.span
                key={menuOpen ? "close" : "open"}
                initial={{ opacity: 0, rotate: menuOpen ? -45 : 45 }}
                animate={{ opacity: 1, rotate: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.18 }}
                className="absolute inset-0 flex items-center justify-center"
              >
                {menuOpen ? <X size={20} /> : <Menu size={20} />}
              </motion.span>
            </AnimatePresence>
          </button>
        </div>

        {/* Menu HP: membuka ke bawah, menutup lebih cepat dari membuka. */}
        <AnimatePresence initial={false}>
          {menuOpen && (
            <motion.div
              id="menu-mobile"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1, transition: { duration: 0.28 } }}
              exit={{ height: 0, opacity: 0, transition: { duration: 0.18 } }}
              className="overflow-hidden lg:hidden"
            >
              <div className="border-t border-line px-4 pb-5 pt-4 sm:px-6">
                <div className="md:hidden">{searchForm}</div>
                <nav aria-label="Menu" className="mt-3 flex flex-col">
                  {navigation.map((item) => (
                    <Link
                      key={item.name}
                      href={item.href}
                      onClick={() => setMenuOpen(false)}
                      className="border-b border-line-2 py-3 text-base font-medium text-ink"
                    >
                      {item.name}
                    </Link>
                  ))}
                  {signedIn !== null && (
                    <Link
                      href={account.href}
                      onClick={() => setMenuOpen(false)}
                      className="flex items-center gap-2.5 border-b border-line-2 py-3 text-base font-semibold text-ink md:hidden"
                    >
                      <account.icon size={18} className="text-brand" aria-hidden />
                      {account.label}
                    </Link>
                  )}
                </nav>
                <Link
                  href="/catalog"
                  className="mt-4 flex justify-center rounded-[10px] bg-brand px-5 py-3 font-semibold text-white transition active:scale-[0.98] md:hidden"
                >
                  Cek Harga
                </Link>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
