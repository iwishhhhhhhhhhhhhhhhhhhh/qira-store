import Link from "next/link";
import Logo from "@/components/Logo";
import { getGadgetCatalog } from "@/lib/gadget-catalog";

const baseColumns = [
  {
    title: "Jual",
    links: [
      { name: "Katalog HP", href: "/catalog" },
      { name: "Cek harga", href: "/catalog" },
    ],
  },
  {
    title: "Bantuan",
    links: [
      { name: "Cara kerja", href: "/#cara-kerja" },
      { name: "Potongan harga", href: "/#potongan-harga" },
      { name: "Pertanyaan umum", href: "/#faq" },
    ],
  },
];

export default async function Footer() {
  // Daftar merek diambil dari database (hanya merek yang punya model aktif).
  const brands = await getGadgetCatalog();
  const columns = [
    ...baseColumns,
    ...(brands.length > 0
      ? [
          {
            title: "Merek",
            links: brands.slice(0, 6).map((brand) => ({
              name: brand.name,
              href: `/catalog?brand=${brand.id}`,
            })),
          },
        ]
      : []),
  ];

  return (
    <footer className="bg-ink text-on-ink">
      <div className="mx-auto max-w-[1200px] px-4 pb-8 pt-14 sm:px-6 xl:px-0">
        <div className="flex flex-col gap-10 lg:flex-row lg:justify-between">
          <div className="max-w-[360px]">
            <Logo dark />
            <p className="mt-4 text-[15px] leading-relaxed">
              Jual HP bekas dengan estimasi harga yang jelas. Harga dihitung dari
              model, memori, dan kondisi HP kamu.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-3 sm:gap-12">
            {columns.map((column) => (
              <div key={column.title} className="min-w-0 sm:min-w-[150px]">
                <p className="text-sm font-semibold text-white">{column.title}</p>
                <ul className="mt-3 space-y-1 text-sm">
                  {column.links.map((link) => (
                    <li key={link.name}>
                      {/* py-1.5: area sentuh cukup besar di HP */}
                      <Link href={link.href} className="inline-block py-1.5 transition-colors hover:text-white">
                        {link.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-white/10 pt-6 text-[13px] text-on-ink-faint md:flex-row md:justify-between">
          <p>© {new Date().getFullYear()} Qira Store</p>
          <p>Estimasi bukan harga final. Harga akhir ditentukan setelah pemeriksaan HP.</p>
        </div>
      </div>
    </footer>
  );
}
