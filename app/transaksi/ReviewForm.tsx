"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LoaderCircle, MessageSquareText, Star } from "lucide-react";

const LABELS = ["", "Buruk", "Kurang", "Cukup", "Bagus", "Sangat bagus"];
const MIN = 10;
const MAX = 600;

/** Form ulasan untuk satu transaksi yang sudah selesai. */
export default function ReviewForm({ reference }: { reference: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-[10px] border border-line px-4 py-2.5 text-sm font-semibold text-ink transition hover:border-ink active:scale-[0.98]"
      >
        <MessageSquareText size={16} /> Beri ulasan
      </button>
    );
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");
    if (!rating) return setError("Pilih jumlah bintang dulu.");
    if (comment.trim().length < MIN) return setError(`Ceritakan pengalamanmu minimal ${MIN} karakter.`);

    setBusy(true);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reference, rating, comment }),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) {
        setBusy(false);
        setError(result.error || "Ulasan belum bisa dikirim. Coba lagi.");
        return;
      }
      router.refresh();
    } catch {
      setBusy(false);
      setError("Koneksi terputus. Periksa internet kamu lalu coba lagi.");
    }
  }

  const shown = hover || rating;

  return (
    <form onSubmit={submit} noValidate className="rise-in w-full rounded-xl bg-paper p-4">
      <p className="text-sm font-semibold text-ink">Bagaimana pengalamanmu menjual di Qira Store?</p>

      <div className="mt-3 flex items-center gap-3">
        <div role="radiogroup" aria-label="Rating" className="flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              role="radio"
              aria-checked={rating === n}
              aria-label={`${n} bintang`}
              onClick={() => setRating(n)}
              onMouseEnter={() => setHover(n)}
              className="p-0.5 transition-transform active:scale-90"
            >
              <Star
                size={26}
                strokeWidth={1.5}
                className={n <= shown ? "fill-[#f5a524] text-[#f5a524]" : "fill-white text-line"}
              />
            </button>
          ))}
        </div>
        <span className="text-sm font-medium text-muted">{LABELS[shown]}</span>
      </div>

      <label htmlFor={`comment-${reference}`} className="sr-only">
        Ulasan
      </label>
      <textarea
        id={`comment-${reference}`}
        value={comment}
        onChange={(event) => setComment(event.target.value)}
        maxLength={MAX}
        rows={3}
        placeholder="Contoh: harga sesuai estimasi, admin cepat menghubungi..."
        className="mt-3 w-full resize-none rounded-[10px] border border-line bg-white px-3.5 py-3 text-[15px] text-ink outline-none transition placeholder:text-faint focus:border-brand focus:ring-4 focus:ring-brand-tint"
      />
      <p className="tabular mt-1 text-right text-xs text-faint">
        {comment.trim().length}/{MAX}
      </p>

      {error && (
        <p role="alert" className="mt-2 rounded-[10px] border border-amber-line bg-amber-tint px-3 py-2 text-sm text-amber">
          {error}
        </p>
      )}

      <p className="mt-2 text-xs text-faint">Ulasanmu tampil di website dengan nama depan dan inisial saja.</p>

      <div className="mt-3 flex justify-end gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          disabled={busy}
          className="rounded-[10px] px-4 py-2.5 text-sm font-semibold text-muted transition hover:text-ink"
        >
          Batal
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex items-center gap-2 rounded-[10px] bg-brand px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark enabled:active:scale-[0.98] disabled:opacity-80"
        >
          {busy ? "Mengirim..." : "Kirim ulasan"}
          {busy && <LoaderCircle size={14} className="motion-safe:animate-spin" aria-hidden />}
        </button>
      </div>
    </form>
  );
}
