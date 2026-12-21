import Image from "next/image";
import type { LucideIcon } from "lucide-react";
import { Store } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Renders a licensed local photo when provided; otherwise a neutral branded
 * placeholder (no fake food photography). Placeholders are decorative, so they
 * carry no review labels in the public UI.
 */
export function ImageSlot({
  image,
  icon: Icon = Store,
  tone = "cream",
  className,
  sizes = "(max-width: 768px) 50vw, 25vw",
  priority = false,
}: {
  image?: { src: string; alt: string } | null;
  icon?: LucideIcon;
  tone?: "cream" | "forest";
  className?: string;
  sizes?: string;
  priority?: boolean;
}) {
  if (image) {
    return (
      <div className={cn("relative overflow-hidden bg-cream-100", className)}>
        <Image src={image.src} alt={image.alt} fill sizes={sizes} priority={priority} className="object-cover" />
      </div>
    );
  }
  const dark = tone === "forest";
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex items-center justify-center overflow-hidden",
        dark
          ? "bg-[radial-gradient(120%_90%_at_30%_20%,#1B4A3A_0%,#10372E_45%,#071F1A_100%)]"
          : "bg-[radial-gradient(120%_90%_at_30%_20%,#FFFFFF_0%,#F5EEDC_60%,#EFE5CC_100%)]",
        className,
      )}
    >
      <span className={cn("absolute inset-3 rounded-[10px] border", dark ? "border-gold-400/25" : "border-gold-600/20")} />
      <span
        className={cn(
          "absolute h-[58%] w-[58%] max-h-40 max-w-40 rounded-full border",
          dark ? "border-gold-400/30" : "border-gold-600/25",
        )}
      />
      <Icon strokeWidth={1.25} className={cn("relative h-[26%] w-[26%] max-h-16 max-w-16", dark ? "text-gold-400/80" : "text-forest-800/55")} />
    </div>
  );
}
