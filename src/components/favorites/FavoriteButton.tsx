"use client";

import { Heart } from "lucide-react";
import { useFavorites } from "./FavoritesProvider";
import { useToast } from "@/components/shop/ToastProvider";
import { cn } from "@/lib/utils";

/** Heart toggle. `overlay` sits on a product card image, above the card's full-size link. */
export function FavoriteButton({ slug, name, variant = "overlay", className }: { slug: string; name: string; variant?: "overlay" | "inline"; className?: string }) {
  const fav = useFavorites();
  const toast = useToast();
  const on = fav.ready && fav.has(slug);
  const label = on ? `${name} favorilerden çıkar` : `${name} favorilere ekle`;
  return (
    <button
      type="button"
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        toast(on ? "Favorilerden çıkarıldı" : "Favorilere eklendi");
        fav.toggle(slug);
      }}
      aria-pressed={on}
      aria-label={label}
      title={on ? "Favorilerden çıkar" : "Favorilere ekle"}
      className={cn(
        variant === "overlay"
          ? "absolute right-2 top-2 z-10 flex h-11 w-11 items-center justify-center rounded-full bg-white/90 text-forest-900 shadow-sm backdrop-blur hover:bg-white"
          : "btn border border-line bg-white text-forest-900 hover:bg-cream-100",
        className,
      )}
    >
      <Heart aria-hidden="true" className={cn("h-5 w-5 transition-colors", on && "fill-red-600 text-red-600")} />
      {variant === "inline" && <span>{on ? "Favorilerimde" : "Favorilere Ekle"}</span>}
    </button>
  );
}
