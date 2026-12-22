"use client";

// Home hero: one slide = the current design (dark forest field, photo on the
// right, text on the left). More slides → cross-fading carousel that advances
// every 7 s, pauses on hover/focus/touch and with "reduce motion", swipes on
// phones and has dots, arrows and a pause button (WCAG 2.2.2).
import { getImageProps } from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Ornament } from "@/components/ui/primitives";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { cn } from "@/lib/utils";

export interface HeroSlideView {
  title: string;
  text: string;
  image: { src: string; alt: string } | null;
  /** Phone picture (square/portrait); the browser loads only the one that fits */
  mobileImage?: { src: string; alt: string } | null;
  cta: { label: string; href: string };
}

const INTERVAL = 7000;

/** <picture> with a phone source (< 768 px) and a desktop source; one <img>, no double download. */
function ArtImage({ image, mobile, first }: { image: { src: string; alt: string }; mobile?: { src: string; alt: string } | null; first: boolean }) {
  const common = { alt: image.alt, fill: true, sizes: "100vw", quality: 80 } as const;
  const {
    props: { srcSet: desktopSet, ...rest },
  } = getImageProps({ ...common, src: image.src, ...(first ? { priority: true } : { loading: "lazy" as const }) });
  const mobileSet = mobile ? getImageProps({ ...common, src: mobile.src }).props.srcSet : null;
  return (
    <picture>
      {mobileSet && <source media="(max-width: 767px)" srcSet={mobileSet} sizes="100vw" />}
      {mobileSet && <source media="(min-width: 768px)" srcSet={desktopSet} sizes="100vw" />}
      {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
      <img {...rest} srcSet={mobileSet ? undefined : desktopSet} className={cn("object-cover", mobile ? "object-center md:object-[72%_center]" : "object-[72%_center]")} />
    </picture>
  );
}

export function HeroSlider({
  slides,
  whatsappHref,
  decoration,
  className,
}: {
  slides: HeroSlideView[];
  whatsappHref: string;
  decoration: React.ReactNode;
  className?: string;
}) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false); // pause button
  const [hold, setHold] = useState(false); // hover / focus / touch
  const [reduced, setReduced] = useState(false);
  const touchX = useRef<number | null>(null);
  const many = slides.length > 1;

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(m.matches);
    const on = () => setReduced(m.matches);
    m.addEventListener("change", on);
    return () => m.removeEventListener("change", on);
  }, []);

  const go = useCallback((i: number) => setActive((i + slides.length) % slides.length), [slides.length]);

  useEffect(() => {
    if (!many || paused || hold || reduced) return;
    const t = setTimeout(() => {
      if (document.visibilityState === "visible") go(active + 1);
    }, INTERVAL);
    return () => clearTimeout(t);
  }, [active, many, paused, hold, reduced, go]);

  return (
    <section
      aria-labelledby="hero-title"
      aria-roledescription={many ? "slayt gösterisi" : undefined}
      className={cn("on-dark relative overflow-hidden bg-forest-900 text-cream-50", className)}
      onMouseEnter={() => setHold(true)}
      onMouseLeave={() => setHold(false)}
      onFocus={() => setHold(true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget as Node) && setHold(false)}
      onTouchStart={(e) => {
        touchX.current = e.touches[0].clientX;
        setHold(true);
      }}
      onTouchEnd={(e) => {
        const start = touchX.current;
        touchX.current = null;
        setHold(false);
        if (!many || start == null) return;
        const dx = e.changedTouches[0].clientX - start;
        if (Math.abs(dx) > 50) go(active + (dx < 0 ? 1 : -1));
      }}
    >
      {/* Slides stacked in one grid cell: the section is as tall as the tallest slide. */}
      <div className="grid">
        {slides.map((s, i) => {
          const on = i === active;
          const Title = i === 0 ? "h1" : "p";
          return (
            <div
              key={i}
              role={many ? "group" : undefined}
              aria-roledescription={many ? "slayt" : undefined}
              aria-label={many ? `${i + 1} / ${slides.length}` : undefined}
              aria-hidden={on ? undefined : true}
              // React 18 only renders inert from a string value.
              {...(on ? {} : { inert: "" as unknown as boolean })}
              className={cn("relative [grid-area:1/1] transition-opacity duration-700 motion-reduce:transition-none", on ? "z-[1] opacity-100" : "pointer-events-none opacity-0")}
            >
              {s.image ? (
                <>
                  <ArtImage image={s.image} mobile={s.mobileImage} first={i === 0} />
                  {/* Text-safe overlay: solid tint on small screens, left-side gradient on desktop */}
                  <div aria-hidden="true" className="absolute inset-0 bg-forest-950/75 lg:hidden" />
                  <div aria-hidden="true" className="absolute inset-0 hidden bg-gradient-to-r from-forest-950/95 via-forest-950/55 to-transparent lg:block" />
                </>
              ) : (
                decoration
              )}
              <div className={cn("container-site relative grid min-h-[460px] items-center py-14 lg:min-h-[480px] lg:grid-cols-2 lg:py-16", many && "pb-20 lg:pb-20")}>
                <div className="max-w-xl">
                  <Title id={i === 0 ? "hero-title" : undefined} className="font-display text-[44px] font-medium leading-[1.08] text-cream-50 sm:text-[56px] lg:text-[64px]">
                    {s.title}
                  </Title>
                  <Ornament tone="light" wide className="mt-4" />
                  {s.text && <p className="mt-5 max-w-md text-[17px] leading-relaxed text-cream-100/90">{s.text}</p>}
                  <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:gap-5">
                    {/^https:\/\//.test(s.cta.href) ? (
                      <a href={s.cta.href} target="_blank" rel="noopener noreferrer" className="btn-gold min-h-[48px] px-7 text-[16px] font-bold">
                        {s.cta.label}
                      </a>
                    ) : (
                      <Link href={s.cta.href} className="btn-gold min-h-[48px] px-7 text-[16px] font-bold">
                        {s.cta.label}
                      </Link>
                    )}
                    <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className="btn min-h-[48px] border border-gold-200/80 px-6 text-[16px] font-bold text-cream-50 hover:bg-white/10">
                      <WhatsAppIcon className="h-6 w-6" />
                      WhatsApp’tan Sipariş
                    </a>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {many && (
        <>
          <div className="container-site pointer-events-none absolute inset-x-0 bottom-5 z-[2] flex items-center gap-3">
            <div className="pointer-events-auto flex items-center gap-1">
              {slides.map((_, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => go(i)}
                  aria-label={`${i + 1}. slayt`}
                  aria-current={i === active ? "true" : undefined}
                  className="grid h-8 min-w-8 place-items-center"
                >
                  <span className={cn("block h-2 rounded-full transition-all", i === active ? "w-7 bg-gold-400" : "w-2 bg-cream-50/50 hover:bg-cream-50/80")} />
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              aria-label={paused ? "Slaytları oynat" : "Slaytları durdur"}
              className="pointer-events-auto grid h-8 w-8 place-items-center rounded-full border border-cream-50/30 text-cream-50/90 hover:bg-white/10"
            >
              {paused ? <Play aria-hidden="true" className="h-3.5 w-3.5 fill-current" /> : <Pause aria-hidden="true" className="h-3.5 w-3.5 fill-current" />}
            </button>
          </div>
          <button
            type="button"
            onClick={() => go(active - 1)}
            aria-label="Önceki slayt"
            className="absolute left-3 top-1/2 z-[2] hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-cream-50/30 bg-forest-950/40 text-cream-50 backdrop-blur hover:bg-forest-950/70 xl:grid"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => go(active + 1)}
            aria-label="Sonraki slayt"
            className="absolute right-3 top-1/2 z-[2] hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full border border-cream-50/30 bg-forest-950/40 text-cream-50 backdrop-blur hover:bg-forest-950/70 xl:grid"
          >
            <ChevronRight aria-hidden="true" className="h-5 w-5" />
          </button>
        </>
      )}
    </section>
  );
}
