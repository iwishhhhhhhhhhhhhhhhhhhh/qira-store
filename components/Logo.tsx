import Image from "next/image";
import Link from "next/link";

// Logo Qira Store: ikon "Q + HP" dan tulisan QIRA STORE dari file logo resmi.
export default function Logo({ dark = false }: { dark?: boolean }) {
  return (
    <Link href="/" className="group flex shrink-0 items-center gap-2.5" aria-label="Qira Store, ke beranda">
      <Image
        src="/brand/qira-mark.png"
        alt=""
        width={276}
        height={240}
        priority
        className="h-[30px] w-auto transition-transform duration-300 group-hover:-rotate-6 group-active:scale-95"
      />
      <Image
        src={dark ? "/brand/qira-wordmark-white.png" : "/brand/qira-wordmark.png"}
        alt=""
        width={1411}
        height={200}
        priority
        className="h-[16px] w-auto translate-y-[1px]"
      />
    </Link>
  );
}
