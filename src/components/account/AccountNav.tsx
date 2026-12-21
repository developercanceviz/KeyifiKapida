"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Heart, LogOut, MapPin, Package, UserRound } from "lucide-react";
import { customerLogoutAction } from "@/app/shop-actions";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/hesabim", label: "Siparişlerim", Icon: Package },
  { href: "/hesabim/adresler", label: "Adreslerim", Icon: MapPin },
  { href: "/favorilerim", label: "Favorilerim", Icon: Heart },
  { href: "/hesabim/bilgiler", label: "Bilgilerim", Icon: UserRound },
];

export function AccountNav() {
  const pathname = usePathname();
  const active = (href: string) => (href === "/hesabim" ? pathname === "/hesabim" || pathname.startsWith("/hesabim/siparisler") : pathname.startsWith(href));
  return (
    <nav aria-label="Hesap menüsü" className="flex gap-1 overflow-x-auto rounded-card border border-line bg-white p-1.5 lg:flex-col lg:p-2">
      {ITEMS.map(({ href, label, Icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={active(href) ? "page" : undefined}
          className={cn(
            "flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg px-3 text-[15px] font-semibold",
            active(href) ? "bg-forest-900 text-cream-50" : "text-forest-900 hover:bg-cream-100",
          )}
        >
          <Icon aria-hidden="true" className="h-4 w-4" /> {label}
        </Link>
      ))}
      <form action={customerLogoutAction} className="shrink-0 lg:mt-2 lg:border-t lg:border-line lg:pt-2">
        <button type="submit" className="flex min-h-[44px] w-full items-center gap-2 whitespace-nowrap rounded-lg px-3 text-[15px] font-semibold text-ink-600 hover:bg-cream-100">
          <LogOut aria-hidden="true" className="h-4 w-4" /> Çıkış yap
        </button>
      </form>
    </nav>
  );
}
