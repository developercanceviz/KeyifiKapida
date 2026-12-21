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
      aria-label="Keyfi Kapıda ana sayfa"
      className={cn("inline-flex shrink-0 items-center rounded-md", tone === "dark" && "on-dark", className)}
    >
      {logo ? (
        <Image src={logo.src} alt="" width={logo.width} height={logo.height} priority className="h-10 w-auto min-[380px]:h-12 lg:h-14" />
      ) : (
        <span className="flex flex-col leading-none">
          <span className={cn("whitespace-nowrap font-display text-[21px] font-bold leading-tight sm:text-[26px]", tone === "dark" ? "text-white" : "text-forest-900")}>
            Keyfi Kapıda
          </span>
          <span className={cn("mt-0.5 whitespace-nowrap text-xs sm:text-[13px]", tone === "dark" ? "text-gold-200" : "text-gold-600")}>Keyf-i Kuruyemiş · Konya</span>
        </span>
      )}
    </Link>
  );
}
