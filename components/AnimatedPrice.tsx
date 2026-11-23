"use client";

import { useEffect } from "react";
import { animate, motion, useMotionValue, useReducedMotion, useTransform } from "framer-motion";
import { formatRupiah } from "@/lib/format";
import { EASE_OUT } from "@/components/MotionProvider";

/*
 * Harga yang "bergulir" ke angka baru saat berubah (mis. setelah memilih
 * kondisi HP), supaya pengguna melihat ke mana harganya bergerak.
 * Pembaca layar hanya mendengar angka akhir.
 */
export default function AnimatedPrice({ value, className = "" }: { value: number; className?: string }) {
  const reduceMotion = useReducedMotion();
  const current = useMotionValue(value);
  const text = useTransform(current, (latest) => formatRupiah(Math.round(latest)));

  useEffect(() => {
    if (reduceMotion) {
      current.set(value);
      return;
    }
    const controls = animate(current, value, { duration: 0.5, ease: EASE_OUT });
    return () => controls.stop();
  }, [value, reduceMotion, current]);

  return (
    <span className={className}>
      <motion.span aria-hidden>{text}</motion.span>
      <span className="sr-only">{formatRupiah(value)}</span>
    </span>
  );
}
