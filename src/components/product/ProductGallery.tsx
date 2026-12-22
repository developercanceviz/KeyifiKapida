"use client";

// Product gallery: swipeable main stage (native scroll-snap on phones), thumbnail
// strip, dots, arrow buttons and keyboard arrows. Items can be photos, uploaded
// videos or YouTube videos; videos load only when the shopper presses play.
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Play } from "lucide-react";
import type { CategoryIcon } from "@/lib/catalog/types";
import { youtubeEmbed, youtubeId, youtubeThumb, type GalleryItem } from "@/lib/catalog/media";
import { categoryIcons } from "@/components/ui/primitives";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { cn } from "@/lib/utils";

const stageCls = "aspect-[4/3] w-full md:aspect-[4/5]";

export function ProductGallery({
  items,
  productName,
  icon,
}: {
  items: GalleryItem[];
  productName: string;
  icon?: CategoryIcon;
}) {
  const [active, setActive] = useState(0);
  /** Videos the shopper started (they stay mounted so they can be paused when swiping away) */
  const [playing, setPlaying] = useState<Set<number>>(new Set());
  const track = useRef<HTMLDivElement>(null);

  const go = useCallback(
    (i: number) => {
      const n = (i + items.length) % items.length;
      const el = track.current;
      if (el) el.scrollTo({ left: n * el.clientWidth, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      setActive(n);
    },
    [items.length],
  );

  // Swiping updates the active item (and the thumbnails / dots).
  const onScroll = () => {
    const el = track.current;
    if (!el) return;
    const i = Math.round(el.scrollLeft / el.clientWidth);
    if (i !== active) setActive(i);
  };

  // Pause any uploaded video that is no longer on screen.
  useEffect(() => {
    track.current?.querySelectorAll<HTMLVideoElement>("video[data-i]").forEach((v) => {
      if (Number(v.dataset.i) !== active) v.pause();
    });
  }, [active]);

  if (items.length === 0) {
    return <ImageSlot icon={icon ? categoryIcons[icon] : undefined} className={cn(stageCls, "rounded-panel border border-line")} />;
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight") {
      e.preventDefault();
      go(active + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(active - 1);
    }
  };
  const many = items.length > 1;
  const label = (m: GalleryItem, i: number) => `${m.type === "image" ? "Görsel" : "Video"} ${i + 1}${m.alt ? `: ${m.alt}` : ""}`;

  return (
    <figure className="flex min-w-0 flex-col gap-3">
      <div className="group relative" role={many ? "region" : undefined} aria-roledescription={many ? "galeri" : undefined} aria-label={many ? `${productName} galerisi` : undefined} onKeyDown={onKey}>
        <div
          ref={track}
          onScroll={onScroll}
          className={cn(
            "flex snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-panel border border-line bg-cream-100 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
            stageCls,
          )}
        >
          {items.map((m, i) => (
            <div
              key={`${m.src}-${i}`}
              className="relative h-full w-full shrink-0 snap-center snap-always"
              aria-roledescription={many ? "slayt" : undefined}
              aria-label={many ? `${i + 1} / ${items.length}` : undefined}
              aria-hidden={many && i !== active ? true : undefined}
            >
              {m.type === "image" ? (
                <Image src={m.src} alt={m.alt} fill priority={i === 0} sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 45vw" className="object-cover" />
              ) : (
                <VideoSlide item={m} index={i} started={playing.has(i)} onStart={() => setPlaying((s) => new Set(s).add(i))} productName={productName} tabbable={i === active} />
              )}
            </div>
          ))}
        </div>

        {many && (
          <>
            <button
              type="button"
              onClick={() => go(active - 1)}
              aria-label="Önceki görsel"
              className="absolute left-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-forest-900 shadow-sm transition-opacity hover:bg-white md:grid md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100"
            >
              <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => go(active + 1)}
              aria-label="Sonraki görsel"
              className="absolute right-3 top-1/2 hidden h-11 w-11 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-forest-900 shadow-sm transition-opacity hover:bg-white md:grid md:opacity-0 md:focus-visible:opacity-100 md:group-hover:opacity-100"
            >
              <ChevronRight aria-hidden="true" className="h-5 w-5" />
            </button>
            {/* Position dots (phones) */}
            <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5 md:hidden">
              {items.map((_, i) => (
                <span key={i} className={cn("h-1.5 rounded-full bg-white shadow transition-all", i === active ? "w-5" : "w-1.5 opacity-60")} />
              ))}
            </div>
            <span aria-live="polite" className="sr-only">
              {label(items[active], active)}
            </span>
          </>
        )}
      </div>

      {many && (
        <div role="group" aria-label={`${productName} görselleri`} onKeyDown={onKey} className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]">
          {items.map((m, i) => (
            <button
              key={`${m.src}-${i}`}
              type="button"
              onClick={() => go(i)}
              aria-pressed={i === active}
              aria-label={label(m, i)}
              className={cn("relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-forest-900 md:h-20 md:w-20", i === active ? "border-2 border-forest-900" : "border-line hover:border-ink-600")}
            >
              <Thumb item={m} />
            </button>
          ))}
        </div>
      )}
      <figcaption className="text-xs text-ink-600">Görsel temsilidir.</figcaption>
    </figure>
  );
}

function cover(m: GalleryItem): string | null {
  if (m.type === "youtube") {
    const id = youtubeId(m.src);
    return id ? youtubeThumb(id) : null;
  }
  return m.poster ?? null;
}

function Thumb({ item }: { item: GalleryItem }) {
  if (item.type === "image") return <Image src={item.src} alt="" fill sizes="80px" className="object-cover" />;
  const c = cover(item);
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {c && <img src={c} alt="" loading="lazy" className="h-full w-full object-cover opacity-85" />}
      <span className="absolute inset-0 grid place-items-center">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-white/90 text-forest-900 shadow">
          <Play aria-hidden="true" className="h-3.5 w-3.5 translate-x-px fill-current" />
        </span>
      </span>
    </>
  );
}

/** Cover with a ▶ button; pressing it loads the video (muted, with controls) or the YouTube player. */
function VideoSlide({
  item,
  index,
  started,
  onStart,
  productName,
  tabbable,
}: {
  item: GalleryItem;
  index: number;
  started: boolean;
  onStart: () => void;
  productName: string;
  tabbable: boolean;
}) {
  const ytId = item.type === "youtube" ? youtubeId(item.src) : null;
  if (started) {
    if (ytId)
      return (
        <iframe
          src={youtubeEmbed(ytId)}
          title={item.alt || `${productName} videosu`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
          className="absolute inset-0 h-full w-full bg-black"
        />
      );
    return (
      <video
        data-i={index}
        src={item.src}
        poster={item.poster ?? undefined}
        controls
        autoPlay
        muted
        playsInline
        loop
        preload="metadata"
        aria-label={item.alt || `${productName} videosu`}
        className="absolute inset-0 h-full w-full bg-black object-contain"
      />
    );
  }
  const c = cover(item);
  return (
    <button type="button" onClick={onStart} tabIndex={tabbable ? 0 : -1} aria-label={`Videoyu oynat${item.alt ? `: ${item.alt}` : ""}`} className="absolute inset-0 block h-full w-full bg-forest-900">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {c && <img src={c} alt="" loading="lazy" className="h-full w-full object-cover" />}
      <span className="absolute inset-0 grid place-items-center bg-forest-950/20">
        <span className="grid h-16 w-16 place-items-center rounded-full bg-white/95 text-forest-900 shadow-card transition-transform hover:scale-105">
          <Play aria-hidden="true" className="h-7 w-7 translate-x-0.5 fill-current" />
        </span>
      </span>
      <span className="absolute left-3 top-3 rounded-full bg-forest-950/80 px-2.5 py-1 text-xs font-semibold text-white">{item.type === "youtube" ? "YouTube videosu" : "Video"}</span>
    </button>
  );
}
