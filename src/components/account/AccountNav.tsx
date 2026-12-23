"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowLeft, ChevronRight, CircleHelp, Heart, LogOut, MapPin, Package, UserRound } from "lucide-react";
import { customerLogoutAction } from "@/app/shop-actions";
import { cn } from "@/lib/utils";

const ITEMS = [
  { href: "/hesabim", label: "Siparişlerim", Icon: Package },
  { href: "/hesabim/adresler", label: "Adreslerim", Icon: MapPin },
  { href: "/favorilerim", label: "Favorilerim", Icon: Heart },
  { href: "/hesabim/bilgiler", label: "Bilgilerim", Icon: UserRound },
  { href: "/iletisim", label: "Yardım ve İletişim", Icon: CircleHelp },
];

/**
 * Account menu. Desktop: greeting + list in the sidebar on every account page.
 * Phones: the list only on /hesabim (the hub, Stitch "Hesabım"); sub pages get a
 * "← Hesabım" link instead so the content starts high on the screen.
 */
export function AccountNav({ name }: { name: string }) {
  const pathname = usePathname();
  const hub = pathname === "/hesabim";
  const active = (href: string) => (href === "/hesabim" ? pathname === "/hesabim" || pathname.startsWith("/hesabim/siparisler") : pathname.startsWith(href));
  return (
    <>
      {!hub && !pathname.startsWith("/hesabim/siparisler") && (
        <Link href="/hesabim" className="mb-1 inline-flex min-h-[44px] items-center gap-1.5 text-[15px] font-semibold text-forest-900 lg:hidden">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" /> Hesabım
        </Link>
      )}
      <div className={cn("space-y-3", !hub && "max-lg:hidden")}>
        <div className="flex items-center gap-3 rounded-xl border border-line bg-white p-4">
          <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-gold-200 text-forest-950">
            <UserRound aria-hidden="true" className="h-6 w-6" />
          </span>
          <span className="min-w-0">
            <span className="block truncate font-display text-[19px] font-bold text-ink-900">Merhaba {name}!</span>
            <span className="block text-[13px] leading-snug text-ink-600">Siparişlerinizi ve adreslerinizi buradan yönetin.</span>
          </span>
        </div>
        <nav aria-label="Hesap menüsü" className="overflow-hidden rounded-xl border border-line bg-white">
          <ul className="divide-y divide-line">
            {ITEMS.map(({ href, label, Icon }) => (
              <li key={href}>
                <Link
                  href={href === "/hesabim" && hub ? "#orders-title" : href}
                  aria-current={active(href) ? "page" : undefined}
                  className={cn("flex min-h-[52px] items-center gap-3 px-4 text-[15px] font-semibold", active(href) ? "bg-cream-100 text-forest-950" : "text-ink-900 hover:bg-cream-50")}
                >
                  <Icon aria-hidden="true" className={cn("h-5 w-5 shrink-0", active(href) ? "text-gold-600" : "text-forest-900")} />
                  <span className="flex-1">{label}</span>
                  <ChevronRight aria-hidden="true" className="h-4 w-4 text-ink-600" />
                </Link>
              </li>
            ))}
            <li>
              <form action={customerLogoutAction}>
                <button type="submit" className="flex min-h-[52px] w-full items-center gap-3 px-4 text-[15px] font-semibold text-error hover:bg-cream-50">
                  <LogOut aria-hidden="true" className="h-5 w-5 shrink-0" /> Çıkış yap
                </button>
              </form>
            </li>
          </ul>
        </nav>
      </div>
    </>
  );
}
