"use client";

// Deal cards (product + gram option, price/discount read from the product) and
// the swipeable card row used as the phone hero and under the desktop hero.
import Image from "next/image";
import Link from "next/link";
import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, ShoppingBag } from "lucide-react";
import type { Product } from "@/lib/catalog/types";
import { formatTry } from "@/lib/catalog/query";
import { useSite } from "@/components/layout/SiteProvider";
import { useCart } from "@/components/cart/CartProvider";
import { useAddToCart } from "@/components/shop/useAddToCart";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { Ornament } from "@/components/ui/primitives";
import { cn } from "@/lib/utils";

export interface DealView {
  product: Pick<Product, "slug" | "name" | "images" | "variants">;
  variant: string;
  price: number;
  regular?: number;
  percent?: number;
  dateLabel?: string | null;
  image: { src: string; alt: string } | null;
}

export interface BrandCardView {
  title: string;
  text: string;
  image: { src: string; alt: string } | null;
  cta: { label: string; href: string };
}

const cardShell = "relative isolate flex aspect-[20/21] w-full flex-col justify-end overflow-hidden rounded-[20px] bg-forest-950 text-cream-50 shadow-card";
const shade = "absolute inset-0 -z-10 bg-gradient-to-t from-forest-950 via-forest-950/70 via-45% to-transparent";

export function DealCard({ deal, eager = false, headingLevel = "h3" }: { deal: DealView; eager?: boolean; headingLevel?: "h2" | "h3" }) {
  const site = useSite();
  const cart = useCart();
  const add = useAddToCart();
  const H = headingLevel;
  const inCart = cart.items.find((i) => i.slug === deal.product.slug && i.variant === deal.variant)?.qty ?? 0;
  const href = `/urun/${deal.product.slug}`;
  return (
    <article className={cardShell}>
      {deal.image && (
        <Image src={deal.image.src} alt={deal.image.alt} fill sizes="(max-width: 767px) 88vw, (max-width: 1023px) 50vw, 33vw" loading={eager ? "eager" : "lazy"} className="-z-20 object-cover" />
      )}
      <div aria-hidden="true" className={shade} />
      <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
        {deal.dateLabel ? <span className="rounded-full bg-white px-3 py-1 text-[13px] font-bold text-ink-900 shadow-sm">{deal.dateLabel}</span> : <span />}
        {deal.percent ? <span className="rounded-full bg-gold-400 px-3 py-1 text-[13px] font-bold text-forest-950 shadow-sm">%{deal.percent} indirim</span> : null}
      </div>
      <div className="p-4 sm:p-5">
        <H className="font-display text-[26px] font-medium leading-tight text-white sm:text-[28px]">
          <Link href={href} className="after:absolute after:inset-0 after:z-0 after:rounded-[20px] focus:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-gold-400">
            {deal.product.name}
          </Link>
        </H>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
          <div className="shrink-0">
            <p className="text-sm text-cream-100/85">
              {deal.variant}
              {deal.regular != null && (
                <>
                  {" · "}
                  <s aria-label={`Normal fiyat ${formatTry(deal.regular)}`}>{formatTry(deal.regular)}</s>
                </>
              )}
            </p>
            <p className="text-[28px] font-bold leading-tight tabular-nums text-gold-200 sm:text-[30px]">
              {deal.regular != null && <span className="sr-only">İndirimli fiyat </span>}
              {formatTry(deal.price)}
            </p>
          </div>
          {site.orders.enabled ? (
            <button
              type="button"
              onClick={() => add(deal.product, deal.variant)}
              aria-label={`${deal.product.name} ${deal.variant} sepete ekle`}
              className="relative z-10 inline-flex min-h-[48px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-gold-400 max-[359px]:w-full px-4 text-[15px] font-bold text-forest-950 hover:bg-gold-200"
            >
              <ShoppingBag aria-hidden="true" className="h-4 w-4" />
              {inCart ? `Sepette (${inCart}) +` : "Sepete ekle"}
            </button>
          ) : (
            <span aria-hidden="true" className="relative inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-xl max-[359px]:w-full bg-gold-400 px-4 text-[15px] font-bold text-forest-950">
              İncele
            </span>
          )}
        </div>
      </div>
    </article>
  );
}

/** Brand slide in card form (phone hero only). The first one carries the page h1. */
export function BrandCard({ slide, whatsappHref, first }: { slide: BrandCardView; whatsappHref: string; first: boolean }) {
  const T = first ? "h1" : "h2";
  const external = /^https:\/\//.test(slide.cta.href);
  return (
    <div className={cardShell}>
      {slide.image && <Image src={slide.image.src} alt={slide.image.alt} fill sizes="88vw" loading={first ? "eager" : "lazy"} className="-z-20 object-cover" />}
      <div aria-hidden="true" className={shade} />
      <div className="p-5">
        <T className="font-display text-[32px] font-medium leading-[1.08] text-white">{slide.title}</T>
        <Ornament tone="light" className="mt-3" />
        {slide.text && <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-cream-100/90">{slide.text}</p>}
        <div className="mt-4 flex items-center gap-2">
          {external ? (
            <a href={slide.cta.href} target="_blank" rel="noopener noreferrer" className="btn-gold min-h-[48px] flex-1 px-5 text-[15px] font-bold">
              {slide.cta.label}
            </a>
          ) : (
            <Link href={slide.cta.href} className="btn-gold min-h-[48px] flex-1 px-5 text-[15px] font-bold">
              {slide.cta.label}
            </Link>
          )}
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="WhatsApp’tan sipariş"
            className="grid h-12 w-12 shrink-0 place-items-center rounded-xl border border-gold-200/80 text-cream-50 hover:bg-white/10"
          >
            <WhatsAppIcon className="h-6 w-6" />
          </a>
        </div>
      </div>
    </div>
  );
}

/**
 * Horizontal card row with scroll-snap and light arrows (no auto-advance).
 * "phone": tall 3:4 cards, one at a time with the next one peeking; small
 * translucent arrows over the card edges. "row": 2 cards on tablets, 3 on
 * desktop, arrows beside the row.
 */
export function CardCarousel({ children, mode, label }: { children: React.ReactNode; mode: "phone" | "row"; label: string }) {
  const items = Children.toArray(children);
  const n = items.length;
  const track = useRef<HTMLUListElement>(null);
  const [active, setActive] = useState(0);
  const [reduced, setReduced] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });

  useEffect(() => {
    setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  const step = () => {
    const el = track.current;
    const first = el?.children[0] as HTMLElement | undefined;
    const second = el?.children[1] as HTMLElement | undefined;
    return first && second ? second.offsetLeft - first.offsetLeft : el?.clientWidth ?? 1;
  };

  const go = useCallback(
    (i: number) => {
      const el = track.current;
      if (!el) return;
      const max = el.scrollWidth - el.clientWidth;
      el.scrollTo({ left: Math.min(max, Math.max(0, i * step())), behavior: reduced ? "auto" : "smooth" });
    },
    [reduced],
  );

  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.min(n - 1, Math.round(el.scrollLeft / step()));
    const start = el.scrollLeft < 4;
    const end = el.scrollLeft > el.scrollWidth - el.clientWidth - 4;
    // Only update when something changed (a new object every call would re-render forever).
    setActive((a) => (a === i ? a : i));
    setEdges((e) => (e.start === start && e.end === end ? e : { start, end }));
  };

  // Arrow state after the first layout and on resize.
  useEffect(() => {
    onScroll();
    window.addEventListener("resize", onScroll);
    return () => window.removeEventListener("resize", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  const phone = mode === "phone";
  const showArrows = phone ? n > 1 : n > 2;
  const arrow = phone
    ? "top-1/2 z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/70 text-forest-950 shadow-sm backdrop-blur-sm transition-opacity hover:bg-white/90 disabled:pointer-events-none disabled:opacity-0"
    : "top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-forest-900 shadow-card transition-opacity hover:bg-cream-50 disabled:pointer-events-none disabled:opacity-0";

  return (
    <div role="region" aria-roledescription="kart dizisi" aria-label={label} className="relative">
      <ul
        ref={track}
        onScroll={onScroll}
        className={cn(
          "flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          phone ? "scroll-px-4 gap-3 px-4" : "gap-4 lg:gap-5",
        )}
      >
        {items.map((child, i) => (
          <li
            key={i}
            aria-roledescription="kart"
            aria-label={`${i + 1} / ${n}`}
            className={cn(
              "shrink-0 snap-start",
              // Phones: tall portrait cards (3:4), next card peeks in.
              phone ? cn("[&>*]:aspect-[3/4]", n > 1 ? "w-[88%]" : "w-full") : "w-[calc((100%-16px)/2)] lg:w-[calc((100%-40px)/3)]",
            )}
          >
            {child}
          </li>
        ))}
      </ul>

      {showArrows && (
        <>
          <button
            type="button"
            onClick={() => go(active - 1)}
            disabled={edges.start}
            aria-label={phone ? "Önceki kart" : "Önceki kartlar"}
            className={cn("absolute", arrow, phone ? "left-2" : "-left-4 xl:-left-5")}
          >
            <ChevronLeft aria-hidden="true" className={phone ? "h-4 w-4" : "h-5 w-5"} />
          </button>
          <button
            type="button"
            onClick={() => go(active + 1)}
            disabled={edges.end}
            aria-label={phone ? "Sonraki kart" : "Sonraki kartlar"}
            className={cn("absolute", arrow, phone ? "right-2" : "-right-4 xl:-right-5")}
          >
            <ChevronRight aria-hidden="true" className={phone ? "h-4 w-4" : "h-5 w-5"} />
          </button>
          <span aria-live="polite" className="sr-only">
            {`${active + 1} / ${n}`}
          </span>
        </>
      )}
    </div>
  );
}
