import { ViewTransition } from "react";

/*
 * Transisi antarhalaman. Pasang di setiap page (bukan layout), membungkus <main>.
 *
 * - Pindah halaman biasa       -> konten memudar ("page-fade").
 * - Link/push dengan tipe       -> bergeser sesuai arah:
 *     transitionTypes={NAV_FORWARD}  langkah berikutnya di alur jual
 *     transitionTypes={NAV_BACK}     kembali ke langkah sebelumnya
 *
 * Animasinya ada di app/globals.css (bagian "Transisi antarhalaman").
 */

export const NAV_FORWARD = ["nav-forward"];
export const NAV_BACK = ["nav-back"];

const BY_TYPE = {
  "nav-forward": "nav-forward",
  "nav-back": "nav-back",
  default: "page-fade",
};

export default function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter={BY_TYPE} exit={BY_TYPE} default="none">
      {children}
    </ViewTransition>
  );
}

/*
 * Foto HP yang sama di dua halaman (kartu katalog -> halaman detail) diberi
 * nama yang sama supaya browser memindahkannya, bukan menghilang lalu muncul.
 * Nama harus unik di satu halaman.
 */
export function PhoneMorph({ id, children }: { id?: string; children: React.ReactNode }) {
  if (!id) return children;

  return (
    <ViewTransition name={`phone-${id}`} share="phone-morph" default="none">
      {children}
    </ViewTransition>
  );
}
