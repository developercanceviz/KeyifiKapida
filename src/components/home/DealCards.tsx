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

/** Photo on top (no overlay), text on a solid panel below. The carousel sets the height. */
const cardShell = "relative isolate flex h-full w-full flex-col overflow-hidden rounded-[20px] bg-forest-950 text-cream-50";
const photo = "relative min-h-0 flex-1 bg-forest-900";

export function DealCard({ deal, eager = false, headingLevel = "h3" }: { deal: DealView; eager?: boolean; headingLevel?: "h2" | "h3" }) {
  const site = useSite();
  const cart = useCart();
  const add = useAddToCart();
  const H = headingLevel;
  const inCart = cart.items.find((i) => i.slug === deal.product.slug && i.variant === deal.variant)?.qty ?? 0;
  const href = `/urun/${deal.product.slug}`;
  return (
    <article className={cardShell}>
      <div className={photo}>
        {deal.image && (
          <Image src={deal.image.src} alt={deal.image.alt} fill sizes="(max-width: 767px) 88vw, (max-width: 1023px) 50vw, 33vw" loading={eager ? "eager" : "lazy"} className="object-cover" />
        )}
        <div className="absolute inset-x-3 top-3 flex items-start justify-between gap-2">
          {deal.dateLabel ? <span className="rounded-full bg-white px-3 py-1 text-[13px] font-bold text-ink-900 shadow-sm">{deal.dateLabel}</span> : <span />}
          {deal.percent ? (
            <span className="grid h-[60px] w-[60px] shrink-0 place-items-center rounded-full bg-gold-400 text-center font-bold leading-none text-forest-950 shadow-md">
              <span>
                <span className="block text-[20px]">%{deal.percent}</span>
                <span className="block text-[11px] uppercase tracking-wide">indirim</span>
              </span>
            </span>
          ) : null}
        </div>
      </div>
      <div className="shrink-0 px-4 pb-3 pt-2.5 sm:px-5 sm:pb-4">
        <H className="line-clamp-1 font-display text-[21px] font-medium leading-tight text-white sm:text-[24px]">
          <Link href={href} className="after:absolute after:inset-0 after:z-0 after:rounded-[20px] focus:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-gold-400">
            {deal.product.name}
          </Link>
        </H>
        <p className="mt-1.5 flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <span className="text-[30px] font-bold leading-none tabular-nums text-gold-200">
            {deal.regular != null && <span className="sr-only">İndirimli fiyat </span>}
            {formatTry(deal.price)}
          </span>
          {deal.regular != null && (
            <s className="text-[19px] font-semibold tabular-nums text-cream-100/75 decoration-error decoration-2" aria-label={`Normal fiyat ${formatTry(deal.regular)}`}>
              {formatTry(deal.regular)}
            </s>
          )}
          <span className="text-sm text-cream-100/80">{deal.variant}</span>
        </p>
        {site.orders.enabled ? (
          <button
            type="button"
            onClick={() => add(deal.product, deal.variant)}
            aria-label={`${deal.product.name} ${deal.variant} sepete ekle`}
            className="relative z-10 mt-2.5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-gold-400 px-4 text-[16px] font-bold text-forest-950 hover:bg-gold-200"
          >
            <ShoppingBag aria-hidden="true" className="h-5 w-5" />
            {inCart ? `Sepette (${inCart}) · bir tane daha ekle` : "Sepete ekle"}
          </button>
        ) : (
          <span aria-hidden="true" className="relative mt-2.5 inline-flex min-h-[46px] w-full items-center justify-center rounded-xl bg-gold-400 px-4 text-[16px] font-bold text-forest-950">
            İncele
          </span>
        )}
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
      <div className={photo}>{slide.image && <Image src={slide.image.src} alt={slide.image.alt} fill sizes="88vw" loading={first ? "eager" : "lazy"} className="object-cover" />}</div>
      <div className="shrink-0 p-4">
        <T className="font-display text-[28px] font-medium leading-[1.08] text-white">{slide.title}</T>
        <Ornament tone="light" className="mt-2" />
        {slide.text && <p className="mt-2 line-clamp-2 text-[15px] leading-snug text-cream-100/90">{slide.text}</p>}
        <div className="mt-3 flex items-center gap-2">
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

  // Phones: cards fill the space between the header and the bottom bar.
  const [fitH, setFitH] = useState<number | null>(null);
  useEffect(() => {
    if (mode !== "phone") return;
    const fit = () => {
      const el = track.current;
      if (!el) return;
      const top = el.getBoundingClientRect().top + window.scrollY;
      const bar = document.querySelector<HTMLElement>('nav[aria-label="Hızlı menü"]');
      const bottom = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().height : 0;
      // Down to the bottom bar, no gap…
      const fill = window.innerHeight - top - bottom;
      // …but the photo stays portrait (at least 4:5) on short screens; then the card runs under the bar.
      const cardW = (el.children[0] as HTMLElement | undefined)?.offsetWidth ?? el.clientWidth * 0.82;
      const minH = cardW * 1.25 + 150;
      setFitH(Math.round(Math.min(Math.max(fill, minH), 820)));
    };
    fit();
    // Only width changes (rotation), not the browser bar hiding on scroll.
    let w = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== w) {
        w = window.innerWidth;
        fit();
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [mode]);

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

  /*
   * Touch: the browser only pans vertically over the cards (touch-action: pan-y),
   * so a mostly-vertical swipe always scrolls the page. A clearly sideways swipe
   * drags the row here and then settles on the previous / next card.
   */
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let x0 = 0, y0 = 0, left0 = 0, i0 = 0, dx = 0;
    let axis: "x" | "y" | null = null;
    let settle: ReturnType<typeof setTimeout> | undefined;
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      clearTimeout(settle);
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      left0 = el.scrollLeft;
      i0 = Math.round(el.scrollLeft / step());
      dx = 0;
      axis = null;
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 1 || axis === "y") return;
      dx = e.touches[0].clientX - x0;
      const dy = e.touches[0].clientY - y0;
      if (!axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
        if (axis === "y") return;
        el.style.scrollSnapType = "none";
      }
      el.scrollLeft = left0 - dx;
    };
    const end = () => {
      if (axis !== "x") return;
      axis = null;
      const last = el.children.length - 1;
      const to = Math.min(last, Math.max(0, i0 + (dx < -40 ? 1 : dx > 40 ? -1 : 0)));
      const max = el.scrollWidth - el.clientWidth;
      el.scrollTo({ left: Math.min(max, to * step()), behavior: reduced ? "auto" : "smooth" });
      settle = setTimeout(() => (el.style.scrollSnapType = ""), 450);
    };
    el.addEventListener("touchstart", start, { passive: true });
    el.addEventListener("touchmove", move, { passive: true });
    el.addEventListener("touchend", end);
    el.addEventListener("touchcancel", end);
    return () => {
      clearTimeout(settle);
      el.removeEventListener("touchstart", start);
      el.removeEventListener("touchmove", move);
      el.removeEventListener("touchend", end);
      el.removeEventListener("touchcancel", end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reduced]);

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
    ? "top-[38%] z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/70 text-forest-950 shadow-sm backdrop-blur-sm transition-opacity hover:bg-white/90 disabled:pointer-events-none disabled:opacity-0"
    : "top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-forest-900 shadow-card transition-opacity hover:bg-cream-50 disabled:pointer-events-none disabled:opacity-0";

  return (
    <div role="region" aria-roledescription="kart dizisi" aria-label={label} className="relative">
      <ul
        ref={track}
        onScroll={onScroll}
        className={cn(
          "flex touch-pan-y snap-x snap-mandatory overflow-x-auto overscroll-x-contain [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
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
              // Phones: height fitted to the screen (3:4 until measured), next card peeks in.
              phone ? cn(fitH ? "" : "aspect-[3/5]", n > 1 ? "w-[82%]" : "w-full") : "aspect-[4/5] w-[calc((100%-16px)/2)] lg:w-[calc((100%-40px)/3)]",
            )}
            style={phone && fitH ? { height: fitH } : undefined}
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
