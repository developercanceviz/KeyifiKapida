import { Star } from "lucide-react";
import type { PublicReview } from "@/lib/reviews/service";

const stars = (n: number) => "★".repeat(n) + "☆".repeat(5 - n);

/** Verified-buyer reviews (written from a delivered order). */
export function ProductReviews({ reviews, bare = false }: { reviews: PublicReview[]; bare?: boolean }) {
  const count = reviews.length;
  const avg = count ? reviews.reduce((t, r) => t + r.rating, 0) / count : 0;
  return (
    <section aria-labelledby={bare ? undefined : "reviews-title"} aria-label={bare ? "Müşteri yorumları" : undefined} className={bare ? "" : "mt-6 rounded-card border border-line bg-white p-5"}>
      {!bare && (
        <h2 id="reviews-title" className="font-display text-xl text-forest-900">
          Müşteri yorumları
        </h2>
      )}
      {count ? (
        <>
          <p className="mt-2 flex items-center gap-2 text-sm text-ink-600">
            <Star aria-hidden="true" className="h-4 w-4 fill-gold-400 text-gold-600" />
            <span className="text-base font-semibold text-ink-900">{avg.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</span> / 5 · {count} yorum
          </p>
          <ul className="mt-3 divide-y divide-line">
            {reviews.map((r) => (
              <li key={r.id} className="py-3 text-sm">
                <p className="flex flex-wrap items-center gap-x-2">
                  <span className="font-semibold text-forest-900">{r.author}</span>
                  <span aria-label={`5 üzerinden ${r.rating}`} className="text-gold-600">
                    {stars(r.rating)}
                  </span>
                  <span className="text-xs text-success">Doğrulanmış alıcı</span>
                  <span className="text-xs text-ink-600">{new Date(r.date).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}</span>
                </p>
                {r.text && <p className="mt-1 text-ink-900">{r.text}</p>}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-3 text-sm text-ink-600">Bu ürün için henüz yorum yok.</p>
      )}
      <p className="mt-3 text-xs text-ink-600">Yorumları yalnızca bu ürünü bizden alıp teslim alan müşteriler yazabilir; siparişiniz teslim edildikten sonra sipariş sayfanızdan puan verebilirsiniz.</p>
    </section>
  );
}
