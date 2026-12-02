import { Star } from "lucide-react";

/** Rating bintang (hanya tampilan). */
export default function Stars({ value, size = 16 }: { value: number; size?: number }) {
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={`${value} dari 5 bintang`}>
      {[1, 2, 3, 4, 5].map((n) => (
        <Star
          key={n}
          size={size}
          strokeWidth={1.5}
          className={n <= Math.round(value) ? "fill-[#f5a524] text-[#f5a524]" : "fill-line-2 text-line"}
          aria-hidden
        />
      ))}
    </span>
  );
}
