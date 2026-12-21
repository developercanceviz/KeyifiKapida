"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { RotateCcw } from "lucide-react";
import { submitReviewAction } from "@/app/shop-actions";
import { useCart } from "@/components/cart/CartProvider";
import { useCartDrawer } from "@/components/shop/CartDrawer";
import { useToast } from "@/components/shop/ToastProvider";
import { cn } from "@/lib/utils";

/** "Tekrarla": puts the order's items back in the cart (prices are rechecked in the cart). */
export function ReorderButton({ items, className }: { items: { slug: string; name: string; variant: string; image: string | null; unitPrice: number | null; qty: number }[]; className?: string }) {
  const cart = useCart();
  const drawer = useCartDrawer();
  const toast = useToast();
  return (
    <button
      type="button"
      onClick={() => {
        for (const i of items) cart.add({ slug: i.slug, variant: i.variant, name: i.name, image: i.image ? { src: i.image, alt: i.name } : null, price: i.unitPrice }, i.qty);
        toast("Ürünler sepete eklendi");
        drawer.setOpen(true);
      }}
      className={cn("inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-forest-900 px-3 font-bold text-forest-900", className)}
    >
      <RotateCcw aria-hidden="true" className="h-4 w-4" /> Tekrarla
    </button>
  );
}

export interface Reviewable {
  productId: string;
  slug: string;
  name: string;
  image: string | null;
  review: { rating: number; text: string } | null;
}

/** After delivery: rate each product (verified-buyer reviews). */
export function OrderReviews({ items, orderRef }: { items: Reviewable[]; orderRef: { seq: number } | { token: string } }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="rate-title" className="rounded-2xl border border-[#e6dcc4] bg-white p-5">
      <h3 id="rate-title" className="font-display text-[22px] font-bold text-forest-900">
        Ürünleri puanlayın
      </h3>
      <p className="mt-1 text-sm text-ink-600">Yorumunuz ürün sayfasında “Doğrulanmış alıcı” olarak, adınız kısaltılarak görünür.</p>
      <ul className="mt-3 divide-y divide-[#e6dcc4]">
        {items.map((i) => (
          <li key={i.productId} className="py-3">
            <ReviewRow item={i} orderRef={orderRef} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function ReviewRow({ item, orderRef }: { item: Reviewable; orderRef: { seq: number } | { token: string } }) {
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [text, setText] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const head = (
    <div className="flex items-center gap-3">
      <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-cream-100">{item.image && <Image src={item.image} alt="" fill sizes="48px" className="object-cover" />}</span>
      <b>{item.name}</b>
    </div>
  );
  if (item.review)
    return (
      <div>
        {head}
        <p className="mt-1.5 text-sm">
          <span className="text-[#c58a00]">{"★".repeat(item.review.rating)}{"☆".repeat(5 - item.review.rating)}</span> Teşekkürler, yorumunuz alındı.
        </p>
      </div>
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return setErr("Yıldız seçin.");
        start(async () => {
          const r = await submitReviewAction(orderRef, { productId: item.productId, rating, text });
          if (!r.ok) return setErr(r.error);
          setErr(null);
          router.refresh();
        });
      }}
    >
      {head}
      <div role="radiogroup" aria-label={`${item.name} puanı`} className="mt-2 flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} yıldız`} onClick={() => setRating(n)} className={cn("h-11 w-11 text-[28px] leading-none", n <= rating ? "text-[#c58a00]" : "text-[#d8cfb8]")}>
            ★
          </button>
        ))}
      </div>
      <label className="mt-2 block text-sm font-semibold">
        Yorumunuz <span className="font-normal text-ink-600">(isteğe bağlı)</span>
        <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={600} rows={2} className="mt-1 block w-full rounded-xl border border-[#cfc6b0] px-3 py-2 text-base font-normal" />
      </label>
      {err && (
        <p role="alert" className="mt-1 text-sm text-error">
          {err}
        </p>
      )}
      <button type="submit" disabled={pending} className="mt-2 min-h-[44px] rounded-xl bg-forest-950 px-4 font-bold text-white">
        {pending ? "Gönderiliyor…" : "Yorumu gönder"}
      </button>
    </form>
  );
}
