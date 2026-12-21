import { Stars } from "./Stars";
import type { PublicReview } from "@/lib/reviews/service";

/** "Ürün yorumları": verified-buyer reviews only (written from a delivered order). */
export function ProductReviews({ reviews }: { reviews: PublicReview[] }) {
  const count = reviews.length;
  const avg = count ? reviews.reduce((t, r) => t + r.rating, 0) / count : 0;
  return (
    <section aria-labelledby="reviews-title" className="mt-6 border-t border-[#e6dcc4] pt-5">
      <h2 id="reviews-title" className="font-display text-2xl text-forest-900">
        Ürün yorumları
      </h2>
      {count ? (
        <>
          <div className="mt-3 flex flex-wrap items-center gap-5">
            <div>
              <div className="font-display text-[44px] font-bold leading-none text-forest-950">{avg.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</div>
              <Stars rating={{ avg, count }} size="lg" />
            </div>
            <ul className="min-w-[200px] flex-1 space-y-1">
              {[5, 4, 3, 2, 1].map((s) => {
                const n = reviews.filter((r) => r.rating === s).length;
                return (
                  <li key={s} className="flex items-center gap-2 text-[13px] text-ink-600">
                    <span className="w-6">{s} ★</span>
                    <span className="h-2 flex-1 overflow-hidden rounded bg-cream-100">
                      <span className="block h-full bg-[#c58a00]" style={{ width: `${(n / count) * 100}%` }} />
                    </span>
                    <span className="w-6 text-right">{n}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <ul className="mt-4 space-y-3">
            {reviews.map((r) => (
              <li key={r.id} className="rounded-xl border border-[#e6dcc4] bg-white p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <b>{r.author}</b>
                  <small className="text-[13px] text-ink-600">{new Date(r.date).toLocaleDateString("tr-TR", { day: "numeric", month: "long", year: "numeric" })}</small>
                </div>
                <div className="flex items-center gap-2 text-[13px]">
                  <span className="text-[#c58a00]">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                  <span className="text-[#1f7a4d]">Doğrulanmış alıcı</span>
                </div>
                {r.text && <p className="mt-1.5 text-[15px]">{r.text}</p>}
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-2 text-ink-600">Bu ürün için henüz yorum yok.</p>
      )}
      <p className="mt-3 text-sm text-ink-600">
        Yorumu yalnızca bu ürünü bizden alıp teslim alan müşteriler yazabilir. Teslimattan sonra sipariş sayfanızdan puan verebilirsiniz.
      </p>
    </section>
  );
}
