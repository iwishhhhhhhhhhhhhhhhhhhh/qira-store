"use client";

import Image from "next/image";
import { useId } from "react";
import { PhoneMorph } from "@/components/PageTransition";

type PhoneImageProps = {
  name: string;
  brand: string;
  // Alamat foto produk (opsional). Jika kosong -> ilustrasi otomatis.
  image?: string;
  className?: string;
  // Lebar tampil gambar, supaya browser memilih file yang cukup besar (tidak buram).
  sizes?: string;
  // true untuk gambar utama di atas layar (dimuat lebih dulu).
  preload?: boolean;
  // id model: foto ini "berpindah" ke foto HP yang sama di halaman berikutnya.
  // Hanya untuk satu foto per model di setiap halaman.
  morphId?: string;
};

type CameraStyle = "triple-triangle" | "dual-diagonal" | "triple-column" | "round";

// Warna badan HP, dipilih konsisten berdasarkan nama model.
const PALETTES: Record<string, string[]> = {
  apple: ["#a9c7e6", "#f1c3cc", "#f5e6a3", "#bfe0c6", "#3a3f4d"],
  applePro: ["#8d8d92", "#c4bcae", "#3e4c61", "#2c2e35"],
  samsung: ["#3b3560", "#d8d1c2", "#222733", "#7c90a8"],
  other: ["#2b303b", "#4c6db5", "#c7cad2", "#7a4bd6"],
};

function hash(text: string) {
  let value = 0;
  for (let i = 0; i < text.length; i += 1) {
    value = (value * 31 + text.charCodeAt(i)) >>> 0;
  }
  return value;
}

function getStyle(brand: string, name: string) {
  const isApple = brand.toLowerCase() === "apple";
  const isSamsung = brand.toLowerCase() === "samsung";
  const isPro = /pro|ultra/i.test(name);

  const palette = isApple
    ? isPro
      ? PALETTES.applePro
      : PALETTES.apple
    : isSamsung
      ? PALETTES.samsung
      : PALETTES.other;

  const camera: CameraStyle = isApple
    ? isPro
      ? "triple-triangle"
      : "dual-diagonal"
    : isSamsung
      ? "triple-column"
      : "round";

  return { color: palette[hash(name) % palette.length], camera };
}

function Lens({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="#0f1218" stroke="rgba(255,255,255,0.35)" strokeWidth="1.5" />
      <circle cx={cx} cy={cy} r={r * 0.55} fill="#1c2230" />
      <circle cx={cx - r * 0.25} cy={cy - r * 0.25} r={r * 0.18} fill="rgba(255,255,255,0.35)" />
    </g>
  );
}

function PhoneArt({ name, brand, className }: Pick<PhoneImageProps, "name" | "brand" | "className">) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const { color, camera } = getStyle(brand, name);

  return (
    <svg
      viewBox="0 0 120 230"
      role="img"
      aria-label={name}
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`shine-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.38" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
      </defs>

      {/* bayangan */}
      <ellipse cx="60" cy="222" rx="38" ry="4" fill="rgba(0,0,0,0.14)" />

      {/* tombol samping */}
      <rect x="107" y="62" width="3" height="26" rx="1.5" fill={color} opacity="0.75" />
      <rect x="10" y="56" width="3" height="14" rx="1.5" fill={color} opacity="0.75" />
      <rect x="10" y="76" width="3" height="22" rx="1.5" fill={color} opacity="0.75" />

      {/* badan */}
      <rect x="12" y="6" width="96" height="212" rx="17" fill={color} />
      <rect x="12" y="6" width="96" height="212" rx="17" fill={`url(#shine-${uid})`} />
      <rect
        x="12.75"
        y="6.75"
        width="94.5"
        height="210.5"
        rx="16.5"
        fill="none"
        stroke="rgba(255,255,255,0.28)"
        strokeWidth="1.5"
      />

      {/* modul kamera */}
      {camera === "triple-triangle" && (
        <g>
          <rect x="20" y="14" width="48" height="48" rx="12" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.3)" />
          <Lens cx={34} cy={28} r={8.5} />
          <Lens cx={34} cy={49} r={8.5} />
          <Lens cx={54} cy={38} r={8.5} />
          <circle cx="57" cy="22" r="2.6" fill="#fff6d8" />
          <circle cx="57" cy="53" r="2.2" fill="#14171d" />
        </g>
      )}

      {camera === "dual-diagonal" && (
        <g>
          <rect x="20" y="14" width="40" height="40" rx="11" fill="rgba(255,255,255,0.16)" stroke="rgba(255,255,255,0.3)" />
          <Lens cx={32} cy={26} r={8} />
          <Lens cx={48} cy={42} r={8} />
          <circle cx="50" cy="22" r="2.4" fill="#fff6d8" />
        </g>
      )}

      {camera === "triple-column" && (
        <g>
          <Lens cx={30} cy={28} r={7.5} />
          <Lens cx={30} cy={48} r={7.5} />
          <Lens cx={30} cy={68} r={7.5} />
          <circle cx="46" cy="27" r="2.4" fill="#fff6d8" />
          <circle cx="46" cy="40" r="2" fill="#14171d" />
        </g>
      )}

      {camera === "round" && (
        <g>
          <circle cx="46" cy="40" r="26" fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.32)" strokeWidth="1.5" />
          <Lens cx={46} cy={40} r={13} />
          <Lens cx={34} cy={24} r={5} />
          <Lens cx={58} cy={24} r={5} />
          <circle cx="60" cy="54" r="2.2" fill="#fff6d8" />
        </g>
      )}

      {/* logo polos di tengah (bukan logo merek) */}
      <circle cx="60" cy="140" r="9" fill="rgba(255,255,255,0.22)" />
    </svg>
  );
}

export default function PhoneImage({
  name,
  brand,
  image,
  className = "",
  sizes = "(min-width: 1024px) 300px, 50vw",
  preload = false,
  morphId,
}: PhoneImageProps) {
  if (image) {
    return (
      <PhoneMorph id={morphId}>
        <Image
          src={image}
          alt={name}
          fill
          sizes={sizes}
          quality={90}
          preload={preload}
          // multiply: latar putih foto menyatu dengan latar kartu
          className={`object-contain mix-blend-multiply ${className}`}
        />
      </PhoneMorph>
    );
  }

  return (
    <PhoneMorph id={morphId}>
      <PhoneArt
        name={name}
        brand={brand}
        className={`mx-auto h-full w-auto ${className}`}
      />
    </PhoneMorph>
  );
}