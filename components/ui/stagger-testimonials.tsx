"use client";

import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Stars from "@/components/Stars";

/*
 * Carousel ulasan bertumpuk (diadaptasi dari "stagger testimonials" 21st.dev):
 * kartu tengah menonjol, kartu lain miring di kiri-kanan. Klik kartu atau
 * tombol panah untuk menggeser. Warna memakai token Qira, tanpa foto stok.
 */

export type TestimonialItem = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  meta: string;
};

type Slot = TestimonialItem & { key: string };

const SQRT_5000 = Math.sqrt(5000);
const CLIP = "polygon(50px 0%, calc(100% - 50px) 0%, 100% 50px, 100% 100%, calc(100% - 50px) 100%, 50px 100%, 0 100%, 0 0)";

function Card({
  item,
  position,
  size,
  onMove,
}: {
  item: Slot;
  position: number;
  size: number;
  onMove: (steps: number) => void;
}) {
  const center = position === 0;

  return (
    <div
      role={center ? undefined : "button"}
      tabIndex={center ? undefined : -1}
      aria-hidden={Math.abs(position) > 2 || undefined}
      aria-label={center ? undefined : `Tampilkan ulasan ${item.name}`}
      onClick={() => onMove(position)}
      className={`absolute left-1/2 top-1/2 flex flex-col border-2 p-7 motion-safe:transition-all motion-safe:duration-500 motion-safe:ease-in-out sm:p-8 ${
        center
          ? "z-10 border-ink bg-ink text-white"
          : "z-0 cursor-pointer border-line bg-white text-body hover:border-brand-line"
      }`}
      style={{
        width: size,
        height: size,
        clipPath: CLIP,
        transform: `translate(-50%, -50%) translateX(${(size / 1.5) * position}px) translateY(${
          center ? -65 : position % 2 ? 15 : -15
        }px) rotate(${center ? 0 : position % 2 ? 2.5 : -2.5}deg)`,
        boxShadow: center ? "0px 8px 0px 4px var(--color-line)" : "none",
      }}
    >
      {/* garis sudut terpotong */}
      <span
        aria-hidden
        className={`absolute block origin-top-right rotate-45 ${center ? "bg-ink-2" : "bg-line"}`}
        style={{ right: -2, top: 48, width: SQRT_5000, height: 2 }}
      />

      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className={`grid h-12 w-12 shrink-0 place-content-center text-lg font-bold ${
            center ? "bg-brand text-white" : "bg-brand-tint text-brand-dark"
          }`}
          style={{ boxShadow: `3px 3px 0px ${center ? "var(--color-ink-2)" : "var(--color-line)"}` }}
        >
          {item.name.charAt(0).toUpperCase()}
        </span>
        <Stars value={item.rating} size={15} />
      </div>

      <p
        className={`mt-5 line-clamp-6 text-base font-medium leading-relaxed sm:text-lg ${
          center ? "text-white" : "text-ink"
        }`}
      >
        “{item.comment}”
      </p>

      <div className="mt-auto pt-4">
        <p className={`text-sm font-semibold ${center ? "text-white" : "text-ink"}`}>{item.name}</p>
        <p className={`truncate text-[13px] ${center ? "text-on-ink" : "text-muted"}`}>{item.meta}</p>
      </div>
    </div>
  );
}

export function StaggerTestimonials({ items }: { items: TestimonialItem[] }) {
  const [size, setSize] = useState(365);
  const [list, setList] = useState<Slot[]>(() => items.map((item) => ({ ...item, key: item.id })));

  function move(steps: number) {
    if (steps === 0) return;
    setList((current) => {
      const next = [...current];
      let n = 0;
      const stamp = () => `${Date.now()}-${n++}`;
      if (steps > 0) {
        for (let i = steps; i > 0; i--) {
          const item = next.shift();
          if (item) next.push({ ...item, key: `${item.id}-${stamp()}` });
        }
      } else {
        for (let i = steps; i < 0; i++) {
          const item = next.pop();
          if (item) next.unshift({ ...item, key: `${item.id}-${stamp()}` });
        }
      }
      return next;
    });
  }

  useEffect(() => {
    const query = window.matchMedia("(min-width: 640px)");
    const update = () => setSize(query.matches ? 365 : 290);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  const centerIndex = Math.floor(list.length / 2);
  const current = list[centerIndex];

  return (
    <div
      className="relative w-full overflow-hidden"
      style={{ height: 600 }}
      role="region"
      aria-roledescription="carousel"
      aria-label="Ulasan pelanggan"
      onKeyDown={(event) => {
        if (event.key === "ArrowLeft") move(-1);
        if (event.key === "ArrowRight") move(1);
      }}
    >
      {list.map((item, index) => (
        <Card key={item.key} item={item} position={index - centerIndex} size={size} onMove={move} />
      ))}

      {/* Pembaca layar: umumkan ulasan yang sedang di tengah. */}
      <p className="sr-only" aria-live="polite">
        {current ? `${current.name}, ${current.rating} dari 5 bintang: ${current.comment}` : ""}
      </p>

      {list.length > 1 && (
        <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
          {[
            { steps: -1, label: "Ulasan sebelumnya", Icon: ChevronLeft },
            { steps: 1, label: "Ulasan berikutnya", Icon: ChevronRight },
          ].map(({ steps, label, Icon }) => (
            <button
              key={label}
              type="button"
              onClick={() => move(steps)}
              aria-label={label}
              className="flex h-14 w-14 items-center justify-center border-2 border-line bg-white text-ink transition-colors hover:border-ink hover:bg-ink hover:text-white focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-brand-tint active:scale-95"
            >
              <Icon size={22} />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
