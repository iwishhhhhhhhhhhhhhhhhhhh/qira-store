import Stars from "@/components/Stars";

/*
 * Ulasan yang bergeser otomatis dalam dua baris berlawanan arah
 * (diadaptasi dari "testimonial marquee" 21st.dev). Animasi memakai
 * .marquee / .marquee-track di globals.css: berhenti saat di-hover,
 * dan bisa digeser manual bila pengguna mematikan animasi.
 */

export type MarqueeReview = {
  id: string;
  name: string;
  rating: number;
  comment: string;
  meta: string;
};

// Minimal kartu per putaran supaya baris selalu penuh di layar lebar.
const MIN_PER_LOOP = 8;

function ReviewCard({ review, hidden }: { review: MarqueeReview; hidden?: boolean }) {
  return (
    <figure
      aria-hidden={hidden || undefined}
      className="flex w-[300px] shrink-0 flex-col gap-3 rounded-2xl border border-line bg-white p-5 transition hover:-translate-y-0.5 hover:border-brand-line hover:shadow-[0_8px_24px_-12px_rgba(35,35,35,0.18)]"
    >
      <div className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid h-9 w-9 shrink-0 place-content-center rounded-full bg-brand-tint text-sm font-bold text-brand-dark"
        >
          {review.name.charAt(0).toUpperCase()}
        </span>
        <figcaption className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold text-ink">{review.name}</p>
          <p className="truncate text-xs text-muted">{review.meta}</p>
        </figcaption>
      </div>
      <Stars value={review.rating} size={14} />
      <blockquote className="line-clamp-3 text-sm leading-relaxed text-body">“{review.comment}”</blockquote>
    </figure>
  );
}

function Row({ items, reverse, duration }: { items: MarqueeReview[]; reverse?: boolean; duration: number }) {
  const repeat = Math.max(1, Math.ceil(MIN_PER_LOOP / items.length));
  const loop = Array.from({ length: repeat }, () => items).flat();

  return (
    <div className="marquee">
      <div
        className="marquee-track"
        data-reverse={reverse || undefined}
        style={{ "--marquee-duration": `${duration}s` } as React.CSSProperties}
      >
        {/* Dua salinan identik: track digeser -50% agar putaran mulus. */}
        {[0, 1].map((copy) => (
          <div key={copy} className="flex shrink-0 gap-4 pr-4">
            {loop.map((review, index) => (
              <ReviewCard
                key={`${review.id}-${index}`}
                review={review}
                hidden={copy === 1 || index >= items.length}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function TestimonialMarquee({ items }: { items: MarqueeReview[] }) {
  if (items.length === 0) return null;
  const secondRow = [...items].reverse();

  return (
    <div className="flex flex-col gap-1" aria-label="Ulasan pelanggan">
      <Row items={items} duration={45} />
      <Row items={secondRow} reverse duration={50} />
    </div>
  );
}
