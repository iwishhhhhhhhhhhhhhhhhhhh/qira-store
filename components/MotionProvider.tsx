"use client";

import { MotionConfig } from "framer-motion";

/*
 * Pengaturan bersama untuk animasi framer-motion:
 * - Pengguna yang memilih "kurangi animasi" di sistemnya tidak melihat
 *   gerakan posisi/skala (opacity tetap boleh).
 * - Kurva default sama dengan --ease-out di globals.css, tanpa pantulan.
 */
export const EASE_OUT = [0.22, 1, 0.36, 1] as const;

export default function MotionProvider({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={{ duration: 0.24, ease: EASE_OUT }}>
      {children}
    </MotionConfig>
  );
}
