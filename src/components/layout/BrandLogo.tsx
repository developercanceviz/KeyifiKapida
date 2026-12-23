import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** The owner's round badge (public/brand, supplied 22.12.2026), used unchanged. */
const BADGE = { src: "/brand/logo-rozet-512.png", width: 512, height: 512 };

/**
 * Round badge + bold "KEYFİ KAPIDA" wordmark (Kapıda in gold) + a small line under it.
 * Badge: 46–52 px. Admin can replace the badge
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
        width={128}
        height={128}
        priority={priority}
        className="h-[46px] w-[46px] shrink-0 rounded-full object-contain min-[380px]:h-[52px] min-[380px]:w-[52px] lg:h-[52px] lg:w-[52px]"
      />
      <span className="flex min-w-0 flex-col leading-none">
        <span className={cn("truncate font-display text-[21px] font-extrabold uppercase tracking-[-0.01em] min-[380px]:text-[24px] lg:text-[24px]", tone === "dark" ? "text-white" : "text-forest-900")}>
          Keyfi <span className={tone === "dark" ? "text-gold-400" : "text-gold-600"}>Kapıda</span>
        </span>
        <span className={cn("mt-1 truncate text-[9.5px] font-semibold uppercase tracking-[0.04em] min-[380px]:text-[11px] min-[380px]:tracking-[0.08em]", tone === "dark" ? "text-gold-200" : "text-gold-600")}>{tagline}</span>
      </span>
    </Link>
  );
}
