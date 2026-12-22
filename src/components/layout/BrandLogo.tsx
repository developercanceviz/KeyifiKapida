import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The owner's round badge (public/brand, supplied 22.12.2026), used unchanged. */
const BADGE = { src: "/brand/logo-rozet-512.png", width: 512, height: 512 };

/**
 * Round badge + "Keyfi Kapıda" wordmark + a small line under it.
 * Badge: ~38 px on phones, ~46 px on desktop. Admin can replace the badge
 * picture (Mağaza Bilgileri → Logo) and the small line.
 */
export function BrandLogo({
  tone = "dark",
  className,
  logo = null,
  tagline = "Keyf-i Kuruyemiş · Konya",
  priority = true,
}: {
  tone?: "dark" | "light";
  className?: string;
  /** Owner-uploaded badge picture (admin → Mağaza Bilgileri → Logo); default is the shop's badge. */
  logo?: { src: string; width: number; height: number } | null;
  tagline?: string;
  priority?: boolean;
}) {
  const badge = logo ?? BADGE;
  return (
    <Link
      href="/"
      aria-label="Keyfi Kapıda ana sayfa"
      className={cn("inline-flex min-w-0 items-center gap-2 rounded-md min-[380px]:gap-2.5 lg:gap-3", tone === "dark" && "on-dark", className)}
    >
      <Image
        src={badge.src}
        alt=""
        width={96}
        height={96}
        priority={priority}
        className="h-[34px] w-[34px] shrink-0 rounded-full object-contain min-[380px]:h-[38px] min-[380px]:w-[38px] lg:h-[46px] lg:w-[46px]"
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span className={cn("truncate font-display text-[18px] font-semibold min-[380px]:text-[22px] lg:text-2xl", tone === "dark" ? "text-cream-50" : "text-forest-900")}>
          Keyfi Kapıda
        </span>
        <span className={cn("mt-1 truncate text-[10px] font-medium min-[380px]:text-[11px] min-[380px]:tracking-wide", tone === "dark" ? "text-gold-200" : "text-gold-600")}>{tagline}</span>
      </span>
    </Link>
  );
}
