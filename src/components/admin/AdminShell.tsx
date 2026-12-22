"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { NewOrderBanner, OrderAlertToggle, useOrderAlert } from "./OrderAlert";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  FolderTree,
  Megaphone,
  HelpCircle,
  Store,
  Images,
  Users,
  KeyRound,
  ScrollText,
  UserCog,
  LogOut,
  Menu,
  X,
  ExternalLink,
  ShoppingBag,
  Contact,
  Bike,
  Truck,
  Scale, MessageSquareText, TicketPercent } from "lucide-react";
import { cn } from "@/lib/utils";
import { logoutAction } from "@/app/admin/actions";
import { ToastProvider } from "./ui";

const NAV = [
  { href: "/admin", label: "Panel", icon: LayoutDashboard },
  { href: "/admin/siparisler", label: "Siparişler", icon: ShoppingBag },
  { href: "/admin/kurye", label: "Kurye Listesi", icon: Bike },
  { href: "/admin/musteriler", label: "Müşteriler", icon: Contact },
  { href: "/admin/urunler", label: "Ürünler", icon: Package },
  { href: "/admin/kategoriler", label: "Kategoriler", icon: FolderTree },
  { href: "/admin/kampanyalar", label: "Kampanyalar", icon: Megaphone },
  { href: "/admin/kuponlar", label: "Kuponlar", icon: TicketPercent },
  { href: "/admin/yorumlar", label: "Yorumlar ve Talepler", icon: MessageSquareText },
  { href: "/admin/sss", label: "Sıkça Sorulanlar", icon: HelpCircle },
  { href: "/admin/magaza", label: "Mağaza Bilgileri", icon: Store },
  { href: "/admin/teslimat", label: "Teslimat", icon: Truck },
  { href: "/admin/medya", label: "Medya", icon: Images },
];
const OWNER_NAV = [
  { href: "/admin/yasal", label: "Yasal Metinler", icon: Scale },
  { href: "/admin/kullanicilar", label: "Kullanıcılar", icon: Users },
  { href: "/admin/mcp", label: "MCP / Yapay Zekâ", icon: KeyRound },
  { href: "/admin/kayitlar", label: "İşlem Kaydı", icon: ScrollText },
];

export function AdminShell({
  user,
  pendingOrders = 0,
  children,
}: {
  user: { email: string; name: string; role: "OWNER" | "STAFF" };
  pendingOrders?: number;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const alert = useOrderAlert(pendingOrders);
  const items = user.role === "OWNER" ? [...NAV, ...OWNER_NAV] : NAV;
  const isActive = (href: string) => (href === "/admin" ? pathname === "/admin" : pathname.startsWith(href));

  const nav = (
    <nav aria-label="Yönetim menüsü" className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 py-4">
      {items.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          onClick={() => setOpen(false)}
          aria-current={isActive(href) ? "page" : undefined}
          className={cn(
            "flex min-h-[42px] items-center gap-3 rounded-lg px-3 text-[15px] font-medium transition-colors",
            isActive(href) ? "bg-gold-400 text-forest-950" : "text-cream-100/85 hover:bg-forest-800 hover:text-cream-50",
          )}
        >
          <Icon className="h-[18px] w-[18px]" aria-hidden />
          {label}
          {href === "/admin/siparisler" && alert.pending > 0 && (
            <span className="ml-auto rounded-full bg-error px-2 py-0.5 text-xs font-bold text-white" aria-label={`${alert.pending} onay bekleyen sipariş`}>
              {alert.pending}
            </span>
          )}
        </Link>
      ))}
    </nav>
  );

  const footer = (
    <div className="border-t border-forest-800 p-3">
      <OrderAlertToggle enabled={alert.enabled} onToggle={alert.toggle} dark />
      <Link href="/admin/hesap" onClick={() => setOpen(false)} className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-cream-100/85 hover:bg-forest-800">
        <UserCog className="h-[18px] w-[18px]" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold text-cream-50">{user.name || user.email}</span>
          <span className="block text-xs text-cream-100/60">{user.role === "OWNER" ? "Mağaza sahibi" : "Personel"}</span>
        </span>
      </Link>
      <form action={logoutAction}>
        <button type="submit" className="mt-1 flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 text-sm text-cream-100/85 hover:bg-forest-800">
          <LogOut className="h-[18px] w-[18px]" aria-hidden />
          Çıkış yap
        </button>
      </form>
    </div>
  );

  const brand = (
    <div className="flex items-center justify-between border-b border-forest-800 px-5 py-4">
      <Link href="/admin" className="font-display text-xl font-semibold text-cream-50">
        Keyfi Kapıda <span className="text-gold-400">Yönetim</span>
      </Link>
      <a href="/" target="_blank" rel="noopener noreferrer" className="text-cream-100/70 hover:text-gold-200" aria-label="Siteyi yeni sekmede aç" title="Siteyi aç">
        <ExternalLink className="h-4 w-4" />
      </a>
    </div>
  );

  return (
    <ToastProvider>
      <div className="flex min-h-screen bg-cream-50">
        <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col bg-forest-950 lg:flex print:!hidden">
          {brand}
          {nav}
          {footer}
        </aside>

        {open && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Yönetim menüsü">
            <button type="button" className="absolute inset-0 bg-forest-950/60" aria-label="Menüyü kapat" onClick={() => setOpen(false)} />
            <aside className="absolute inset-y-0 left-0 flex w-72 flex-col bg-forest-950">
              <button type="button" onClick={() => setOpen(false)} className="absolute -right-12 top-3 z-10 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-forest-950 text-cream-100" aria-label="Menüyü kapat">
                <X className="h-5 w-5" />
              </button>
              {brand}
              {nav}
              {footer}
            </aside>
          </div>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-40 flex items-center justify-between border-b border-line bg-white/95 px-4 py-3 backdrop-blur lg:hidden print:hidden">
            <button type="button" onClick={() => setOpen(true)} className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-forest-900 hover:bg-cream-100" aria-label="Menüyü aç">
              <Menu className="h-5 w-5" />
            </button>
            <span className="font-display text-lg font-semibold text-forest-900">Keyfi Kapıda Yönetim</span>
            <span className="w-10" aria-hidden />
          </header>
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-6 md:px-8 md:py-8">{children}</main>
        </div>
      </div>
      <NewOrderBanner orders={alert.fresh} onDismiss={alert.dismiss} />
    </ToastProvider>
  );
}
