import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Uses the owner-supplied logo file unchanged.
 * Until it is supplied, shows a plain text wordmark — never a redrawn mark.
 */
export function BrandLogo({
  tone = "dark",
  className,
  logo = null,
}: {
  tone?: "dark" | "light";
  className?: string;
  /** Owner-uploaded logo (admin → Mağaza Bilgileri). */
  logo?: { src: string; width: number; height: number } | null;
}) {
  return (
    <Link
      href="/"
      aria-label="Keyf-i Kuruyemiş ana sayfa"
      className={cn("inline-flex shrink-0 items-center rounded-md", tone === "dark" && "on-dark", className)}
    >
      {logo ? (
        <Image src={logo.src} alt="" width={logo.width} height={logo.height} priority className="h-10 w-auto min-[380px]:h-12 lg:h-14" />
      ) : (
        <span className="flex flex-col leading-none">
          <span className={cn("font-display text-[19px] font-semibold min-[380px]:text-[22px] lg:text-2xl", tone === "dark" ? "text-cream-50" : "text-forest-900")}>
            Keyf-i Kuruyemiş
          </span>
          <span className={cn("mt-1 text-[11px] font-medium tracking-wide", tone === "dark" ? "text-gold-200" : "text-gold-600")}>
            Karatay · Konya
          </span>
        </span>
      )}
    </Link>
  );
}
