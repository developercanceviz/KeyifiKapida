"use client";

// Deal banners (product + gram option, price/discount read from the product):
// a wide banner slider at the top of the home page, on every screen size.
import Image from "next/image";
import Link from "next/link";
import { Children, useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/lib/catalog/types";
import { formatTry } from "@/lib/catalog/query";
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

const tl = (n: number) => formatTry(n).replace(/,00$/, "");

/** Dark green banner: name, gold price pill and old price on the left, product photo on the right. */
export function DealBanner({ deal, eager = false, headingLevel = "h3" }: { deal: DealView; eager?: boolean; headingLevel?: "h2" | "h3" }) {
  const T = headingLevel;
  const img = deal.image ?? deal.product.images[0] ?? null;
  return (
    <article className="on-dark relative isolate flex h-full overflow-hidden rounded-2xl bg-forest-950 text-white">
      {img && (
        <div className="absolute inset-y-0 right-0 w-[58%]">
          <Image src={img.src} alt={img.alt} fill sizes="(max-width: 768px) 60vw, 640px" priority={eager} loading={eager ? "eager" : "lazy"} className="object-cover" />
          {/* soft edge into the green text side */}
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-forest-950 to-transparent" />
        </div>
      )}
      <div className="relative z-[1] flex w-[60%] flex-col justify-center gap-2 py-4 pl-4 pr-2 min-[400px]:pl-5 md:w-[50%] md:gap-3 md:pl-8">
        {deal.dateLabel && <span className="w-fit rounded-md bg-white/10 px-2 py-0.5 text-[11.5px] font-semibold text-gold-200 md:text-[13px]">{deal.dateLabel}</span>}
        <T className="line-clamp-2 font-display text-[22px] font-extrabold leading-[1.08] tracking-[-0.01em] min-[400px]:text-[25px] md:text-[34px]">
          <Link href={`/urun/${deal.product.slug}`} className="after:absolute after:inset-0 after:z-[2] after:rounded-2xl focus:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-gold-400">
            {deal.product.name}
          </Link>
        </T>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="rounded-xl bg-gold-400 px-3 py-1 font-display text-[21px] font-extrabold leading-tight tabular-nums text-forest-950 min-[400px]:text-[24px] md:text-[30px]">
            {tl(deal.price)}
          </span>
          {deal.regular != null && (
            <s className="font-display text-[15px] font-bold text-cream-50/80 decoration-sale decoration-2 min-[400px]:text-[16px] md:text-[19px]">
              <span className="sr-only">Normal fiyat </span>
              {tl(deal.regular)}
            </s>
          )}
        </p>
        <p className="text-[12.5px] font-medium text-cream-100/75 md:text-[14px]">{deal.variant}</p>
      </div>
      {deal.percent != null && deal.percent > 0 && (
        <span className="absolute left-[50%] top-3 z-[1] grid h-[62px] w-[62px] -rotate-12 place-items-center rounded-full bg-gold-400 text-center font-display font-extrabold leading-[0.95] text-forest-950 shadow-lift ring-2 ring-gold-200/70 md:left-[46%] md:h-[78px] md:w-[78px]">
          <span>
            <span className="block text-[18px] md:text-[22px]">%{deal.percent}</span>
            <span className="block text-[10px] tracking-wide md:text-[11.5px]">İNDİRİM</span>
          </span>
        </span>
      )}
    </article>
  );
}

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(window.matchMedia("(prefers-reduced-motion: reduce)").matches), []);
  return reduced;
}

const ARROW =
  "absolute top-[calc(50%-11px)] z-10 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 text-forest-950 shadow-sm backdrop-blur-sm transition-opacity hover:bg-white disabled:pointer-events-none disabled:opacity-0 md:grid";

/**
 * One banner per view. The browser only pans vertically here (touch-action:
 * pan-y), so a mostly-vertical swipe always scrolls the page; a sideways swipe
 * moves the row with translate3d and settles with one CSS transition (a quick
 * flick counts too). Advances by itself every 6 s until someone touches it.
 */
export function BannerSlider({ children, label }: { children: React.ReactNode; label: string }) {
  const items = Children.toArray(children);
  const n = items.length;
  const viewport = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLUListElement>(null);
  const reduced = useReducedMotion();
  const [active, setActive] = useState(0);
  const [auto, setAuto] = useState(true);
  const activeRef = useRef(0);
  activeRef.current = active;
  const step = () => (viewport.current?.clientWidth ?? 1) + 12; // banner + gap

  const apply = useCallback(
    (x: number, animate: boolean) => {
      const el = rail.current;
      if (!el) return;
      el.style.transition = animate && !reduced ? "transform 380ms cubic-bezier(0.22, 0.8, 0.24, 1)" : "none";
      el.style.transform = `translate3d(${x}px, 0, 0)`;
    },
    [reduced],
  );

  useEffect(() => {
    apply(-active * step(), true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, apply]);

  useEffect(() => {
    let w = window.innerWidth;
    const onResize = () => {
      if (window.innerWidth === w) return;
      w = window.innerWidth;
      apply(-activeRef.current * step(), false);
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apply]);

  // Auto-advance (stops for good after the first swipe, click or focus).
  useEffect(() => {
    if (!auto || reduced || n < 2) return;
    const t = window.setInterval(() => {
      if (!document.hidden) setActive((a) => (a + 1) % n);
    }, 6000);
    return () => window.clearInterval(t);
  }, [auto, reduced, n]);

  const go = (i: number) => {
    setAuto(false);
    setActive(Math.min(n - 1, Math.max(0, i)));
  };

  useEffect(() => {
    const vp = viewport.current;
    if (!vp || n < 2) return;
    let x0 = 0, y0 = 0, t0 = 0, dx = 0, base = 0;
    let axis: "x" | "y" | null = null;
    const start = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      x0 = e.touches[0].clientX;
      y0 = e.touches[0].clientY;
      t0 = performance.now();
      dx = 0;
      axis = null;
      base = -activeRef.current * step();
    };
    const move = (e: TouchEvent) => {
      if (e.touches.length !== 1 || axis === "y") return;
      dx = e.touches[0].clientX - x0;
      const dy = e.touches[0].clientY - y0;
      if (!axis) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        axis = Math.abs(dx) > Math.abs(dy) * 1.3 ? "x" : "y";
        if (axis === "y") return;
        setAuto(false);
      }
      let x = base + dx;
      const max = (n - 1) * step();
      if (x > 0) x = x / 3; // rubber band at the ends
      else if (x < -max) x = -max + (x + max) / 3;
      apply(x, false);
    };
    const end = () => {
      if (axis !== "x") return;
      axis = null;
      const v = dx / Math.max(1, performance.now() - t0);
      const s = step();
      let to = activeRef.current;
      if (dx < -s * 0.2 || (dx < -20 && v < -0.35)) to += 1;
      else if (dx > s * 0.2 || (dx > 20 && v > 0.35)) to -= 1;
      to = Math.min(n - 1, Math.max(0, to));
      if (to === activeRef.current) apply(-to * s, true);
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
    <div role="region" aria-roledescription="kart dizisi" aria-label={label} className="relative" onFocusCapture={() => setAuto(false)}>
      <div ref={viewport} className="touch-pan-y overflow-hidden rounded-2xl">
        <ul ref={rail} className="flex gap-3 will-change-transform">
          {items.map((child, i) => (
            <li
              key={i}
              aria-roledescription="kart"
              aria-label={`${i + 1} / ${n}`}
              onFocusCapture={() => {
                if (i !== activeRef.current) {
                  viewport.current?.scrollTo({ left: 0 });
                  go(i);
                }
              }}
              className="aspect-[2.15/1] w-full shrink-0 md:aspect-auto md:h-[260px] lg:h-[280px]"
            >
              {child}
            </li>
          ))}
        </ul>
      </div>
      {n > 1 && (
        <>
          <button type="button" onClick={() => go(active - 1)} disabled={active === 0} aria-label="Önceki kart" className={cn(ARROW, "left-3")}>
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>
          <button type="button" onClick={() => go(active + 1)} disabled={active === n - 1} aria-label="Sonraki kart" className={cn(ARROW, "right-3")}>
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
          <div className="mt-2 flex justify-center gap-1.5">
            {items.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => go(i)}
                aria-label={`${i + 1}. kart`}
                aria-current={i === active ? "true" : undefined}
                className={cn("flex h-6 items-center", "before:block before:h-2 before:rounded-full before:transition-all", i === active ? "before:w-6 before:bg-forest-900" : "before:w-2 before:bg-ink-600/30")}
              />
            ))}
          </div>
          <span aria-live="polite" className="sr-only">{`${active + 1} / ${n}`}</span>
        </>
      )}
    </div>
  );
}
