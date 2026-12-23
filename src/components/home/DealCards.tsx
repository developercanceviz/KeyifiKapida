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

const ARROW_PHONE =
  "absolute top-[38%] z-10 grid h-8 w-8 -translate-y-1/2 place-items-center rounded-full bg-white/70 text-forest-950 shadow-sm backdrop-blur-sm transition-opacity hover:bg-white/90 disabled:pointer-events-none disabled:opacity-0";
const ARROW_ROW =
  "absolute top-1/2 z-10 grid h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-line bg-white text-forest-900 shadow-card transition-opacity hover:bg-cream-50 disabled:pointer-events-none disabled:opacity-0";

/**
 * Card row. "phone": tall cards, one at a time with the next one peeking,
 * moved with a GPU transform that follows the finger. "row": 2 cards on
 * tablets, 3 on desktop, native scroll-snap with arrows beside it.
 */
export function CardCarousel({ children, mode, label }: { children: React.ReactNode; mode: "phone" | "row"; label: string }) {
  const items = Children.toArray(children);
  return mode === "phone" ? <PhoneCarousel items={items} label={label} /> : <RowCarousel items={items} label={label} />;
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return reduced;
}

/**
 * Phones. The browser only pans vertically here (touch-action: pan-y), so a
 * mostly-vertical swipe always scrolls the page. A sideways swipe moves the
 * row with translate3d (smooth on iOS) and settles with one CSS transition;
 * a quick flick counts too.
 */
function PhoneCarousel({ items, label }: { items: React.ReactNode[]; label: string }) {
  const n = items.length;
  const viewport = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [fitH, setFitH] = useState<number | null>(null);
  const geo = useRef({ step: 0, max: 0 });
  const activeRef = useRef(0);
  activeRef.current = active;

  const offset = (i: number) => -Math.min(i * geo.current.step, geo.current.max);
  const apply = useCallback(
    (x: number, animate: boolean) => {
      const el = rail.current;
      if (!el) return;
      el.style.transition = animate && !reduced ? "transform 360ms cubic-bezier(0.22, 0.8, 0.24, 1)" : "none";
      el.style.transform = `translate3d(${x}px, 0, 0)`;
    },
    [reduced],
  );

  // Measure card step / last position and fit the height between header and bottom bar.
  const measure = useCallback(() => {
    const el = rail.current;
    const vp = viewport.current;
    if (!el || !vp) return;
    const kids = el.children as HTMLCollectionOf<HTMLElement>;
    const first = kids[0];
    const last = kids[kids.length - 1];
    if (!first) return;
    geo.current.step = kids[1] ? kids[1].offsetLeft - first.offsetLeft : vp.clientWidth;
    geo.current.max = Math.max(0, last.offsetLeft + last.offsetWidth + first.offsetLeft - vp.clientWidth);
    // The card always ends right above our bottom bar, so name, price and "Sepete ekle" are visible.
    // Measured from the bar's real position: on iPhone Safari its toolbar takes part of the screen.
    const top = vp.getBoundingClientRect().top;
    const bar = document.querySelector<HTMLElement>('nav[aria-label="Hızlı menü"]');
    const barTop = bar && getComputedStyle(bar).display !== "none" ? bar.getBoundingClientRect().top : window.innerHeight;
    const fill = barTop - top; // both in screen coordinates
    // The photo takes what is left (at least ~150 px so it never disappears).
    setFitH(Math.round(Math.min(Math.max(fill, 300), 820)));
    apply(offset(activeRef.current), false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apply]);

  useEffect(() => {
    measure();
    let w = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth !== w) {
        w = window.innerWidth;
        measure();
      }
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [measure, n]);

  useEffect(() => {
    apply(offset(active), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, apply]);

  const go = (i: number) => setActive(Math.min(n - 1, Math.max(0, i)));

  // Touch drag.
  useEffect(() => {
    const vp = viewport.current;
    if (!vp) return;
    let x0 = 0, y0 = 0, t0 = 0, dx = 0, base = 0;
    let axis: "x" | "y" | null = null;
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = performance.now();
      dx = 0;
      axis = null;
      base = offset(activeRef.current);
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 1 || axis === "y") return;
      dx = e.touches[0].clientX - x0;
      const dy = e.touches[0].clientY - y0;
      if (!axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
        if (axis === "y") return;
      }
      let x = base + dx;
      const max = geo.current.max;
      if (x > 0) x = x / 3; // rubber band at the ends
      else if (x < -max) x = -max + (x + max) / 3;
      apply(x, false);
    };
    const end = () => {
      if (axis !== "x") return;
      axis = null;
      const v = dx / Math.max(1, performance.now() - t0); // px per ms
      const step = geo.current.step || 1;
      let to = activeRef.current;
      if (dx < -step * 0.25 || (dx < -20 && v < -0.35)) to += 1;
      else if (dx > step * 0.25 || (dx > 20 && v > 0.35)) to -= 1;
      to = Math.min(n - 1, Math.max(0, to));
      if (to === activeRef.current) apply(offset(to), true);
      else setActive(to);
    };
    vp.addEventListener("touchstart", start, { passive: true });
    vp.addEventListener("touchmove", move, { passive: true });
    vp.addEventListener("touchend", end);
    vp.addEventListener("touchcancel", end);
    return () => {
      vp.removeEventListener("touchstart", start);
      vp.removeEventListener("touchmove", move);
      vp.removeEventListener("touchend", end);
      vp.removeEventListener("touchcancel", end);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apply, n]);

  return (
    <div role="region" aria-roledescription="kart dizisi" aria-label={label} className="relative">
      <div ref={viewport} className="touch-pan-y overflow-hidden">
        <ul ref={rail} className="flex gap-3 px-4 will-change-transform">
          {items.map((child, i) => (
            <li
              key={i}
              aria-roledescription="kart"
              aria-label={`${i + 1} / ${n}`}
              // Keyboard: focusing a link in another card brings that card in.
              onFocusCapture={() => {
                if (i !== activeRef.current) {
                  viewport.current?.scrollTo({ left: 0 });
                  setActive(i);
                }
              }}
              className={cn("shrink-0", fitH ? "" : "aspect-[3/5]", n > 1 ? "w-[82%]" : "w-full")}
              style={fitH ? { height: fitH } : undefined}
            >
              {child}
            </li>
          ))}
        </ul>
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Önceki kart" className={cn(ARROW_PHONE, "left-2")}>
            <ChevronLeft aria-hidden="true" className="h-4 w-4" />
          </button>
          <button type="button" onClick={() => go(active + 1)} disabled={active === n - 1} aria-label="Sonraki kart" className={cn(ARROW_PHONE, "right-2")}>
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </button>
          <span aria-live="polite" className="sr-only">{`${active + 1} / ${n}`}</span>
        </>
      )}
    </div>
  );
}

/** Tablets and desktop: native scroll-snap row with arrows beside it. */
function RowCarousel({ items, label }: { items: React.ReactNode[]; label: string }) {
  const n = items.length;
  const track = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [edges, setEdges] = useState({ start: true, end: false });

  const step = () => {
    const el = track.current;
    const first = el?.children[0] as HTMLElement | undefined;
    const second = el?.children[1] as HTMLElement | undefined;
    return first && second ? second.offsetLeft - first.offsetLeft : el?.clientWidth ?? 1;
  };

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    el.scrollTo({ left: Math.min(max, Math.max(0, i * step())), behavior: reduced ? "auto" : "smooth" });
  };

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

  useEffect(() => {
    onScroll();
    window.addEventListener("resize", onScroll);
    return () => window.removeEventListener("resize", onScroll);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n]);

  return (
    <div role="region" aria-roledescription="kart dizisi" aria-label={label} className="relative">
      <ul
        ref={track}
        onScroll={onScroll}
        className="flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain [scrollbar-width:none] lg:gap-5 [&::-webkit-scrollbar]:hidden"
      >
        {items.map((child, i) => (
          <li key={i} aria-roledescription="kart" aria-label={`${i + 1} / ${n}`} className="aspect-[4/5] w-[calc((100%-16px)/2)] shrink-0 snap-start lg:w-[calc((100%-40px)/3)]">
            {child}
          </li>
        ))}
      </ul>
      {n > 2 && (
        <>
          <button type="button" onClick={() => go(active - 1)} disabled={edges.start} aria-label="Önceki kartlar" className={cn(ARROW_ROW, "-left-4 xl:-left-5")}>
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => go(active + 1)} disabled={edges.end} aria-label="Sonraki kartlar" className={cn(ARROW_ROW, "-right-4 xl:-right-5")}>
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
          <span aria-live="polite" className="sr-only">{`${active + 1} / ${n}`}</span>
        </>
      )}
    </div>
  );
}
