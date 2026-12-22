"use client";

// Adapted from ShopLamees ProductGallery: thumbnail strip + main image,
// plus keyboard arrows, aria-pressed and a placeholder when no photos exist.
import { useState } from "react";
import type { CategoryIcon } from "@/lib/catalog/types";
import { categoryIcons } from "@/components/ui/primitives";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { cn } from "@/lib/utils";

export function ProductGallery({
  images,
  productName,
  icon,
}: {
  images: { src: string; alt: string }[];
  productName: string;
  icon?: CategoryIcon;
}) {
  const [active, setActive] = useState(0);

  if (images.length === 0) {
    return <ImageSlot icon={icon ? categoryIcons[icon] : undefined} className="aspect-[4/3] w-full rounded-panel border border-line md:aspect-[4/5]" />;
  }

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowDown") {
      e.preventDefault();
      setActive((i) => (i + 1) % images.length);
    } else if (e.key === "ArrowLeft" || e.key === "ArrowUp") {
      e.preventDefault();
      setActive((i) => (i - 1 + images.length) % images.length);
    }
  };

  return (
    <figure className="flex flex-col gap-3">
      <ImageSlot
        image={images[active]}
        priority
        sizes="(max-width: 1024px) 100vw, 55vw"
        className="aspect-[4/3] w-full rounded-panel border border-line md:aspect-[4/5]"
      />
      {images.length > 1 && (
        <div role="group" aria-label={`${productName} görselleri`} onKeyDown={onKey} className="flex gap-2 overflow-x-auto pb-1">
          {images.map((img, i) => (
            <button
              key={img.src}
              type="button"
              onClick={() => setActive(i)}
              aria-pressed={i === active}
              aria-label={`Görsel ${i + 1}: ${img.alt}`}
              className={cn(
                "relative h-16 w-16 shrink-0 md:h-20 overflow-hidden rounded-lg border",
                i === active ? "border-2 border-forest-900" : "border-line hover:border-ink-600",
              )}
            >
              <ImageSlot image={{ src: img.src, alt: "" }} sizes="64px" className="h-full w-full" />
            </button>
          ))}
        </div>
      )}
      <figcaption className="text-xs text-ink-600">Görsel temsilidir.</figcaption>
    </figure>
  );
}
