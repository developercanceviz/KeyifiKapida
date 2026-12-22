import Link from "next/link";
import { AlertTriangle, ArrowRight, Package, ShoppingBag } from "lucide-react";
import { listOrders } from "@/lib/orders/service";
import { formatTry } from "@/lib/catalog/query";
import { prisma } from "@/lib/db";
import { dashboardStats, enquiryDaily } from "@/lib/admin/services";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { getSettings } from "@/lib/settings";
import { listLegalPages } from "@/lib/legal/service";

export const metadata = { title: "Panel" };

const ACTION_LABELS: Record<string, string> = {
  create: "oluşturdu",
  update: "güncelledi",
  delete: "sildi",
  availability: "stok durumunu değiştirdi",
  upload: "görsel yükledi",
  revoke: "iptal etti",
  password: "şifre değiştirdi",
  status: "durumunu değiştirdi",
};
const ENTITY_LABELS: Record<string, string> = {
  product: "Ürün",
  category: "Kategori",
  campaign: "Kampanya",
  faq: "SSS",
  settings: "Mağaza bilgileri",
  media: "Medya",
  user: "Kullanıcı",
  api_key: "MCP anahtarı",
  order: "Sipariş",
  customer: "Müşteri",
  delivery_zone: "Teslimat bölgesi",
  delivery_slot: "Teslimat saati",
  legal_page: "Yasal metin",
};

export default async function DashboardPage() {
  const since30 = new Date(Date.now() - 30 * 86400000);
  const since7 = new Date(Date.now() - 7 * 86400000);
  const [s, daily, pending, orders30, delivered30, settings, localAdmins, legal, openAlerts, newReviews, lowReviews] = await Promise.all([
    dashboardStats(30),
    enquiryDaily(30),
    listOrders({ status: "PENDING", take: 6 }),
    prisma.order.count({ where: { createdAt: { gte: since30 } } }),
    prisma.order.aggregate({ where: { status: "DELIVERED", createdAt: { gte: since30 } }, _sum: { total: true }, _count: { _all: true } }),
    getSettings(),
    prisma.adminUser.count({ where: { isActive: true, email: { endsWith: ".local" } } }),
    listLegalPages(),
    prisma.stockAlert.findMany({ where: { notifiedAt: null }, select: { product: { select: { name: true, status: true } } } }),
    prisma.productReview.count({ where: { createdAt: { gte: since7 } } }),
    prisma.productReview.count({ where: { createdAt: { gte: since7 }, rating: { lte: 2 }, isPublished: true } }),
  ]);
  // "Gelince haber ver" requests not answered yet; flag the ones whose product is back on sale.
  const backInStock = openAlerts.filter((a) => a.product.status !== "UNAVAILABLE").length;
  const emptyLegal = legal.filter((p) => !p.sections.length);
  const max = Math.max(1, ...daily.map((d) => d.count));

  const todo = [
    backInStock > 0 && { text: `${backInStock} “Gelince haber ver” talebinin ürünü yeniden satışta. Müşterilere haber verin.`, href: "/admin/yorumlar" },
    openAlerts.length > backInStock && { text: `${openAlerts.length - backInStock} müşteri tükenen bir ürün için “Gelince haber ver” talebi bıraktı.`, href: "/admin/yorumlar" },
    lowReviews > 0 && { text: `Son 7 günde ${lowReviews} düşük puanlı (1–2 ★) yorum geldi. Okuyup gerekirse müşteriyle iletişime geçin.`, href: "/admin/yorumlar" },
    newReviews > lowReviews && { text: `Son 7 günde ${newReviews} yeni müşteri yorumu geldi.`, href: "/admin/yorumlar" },
    s.sample > 0 && { text: `${s.sample} ürün hâlâ “örnek veri”. Gerçek ad, gramaj ve bilgileri onaylayın.`, href: "/admin/urunler?ornek=1" },
    s.missingAllergen > 0 && { text: `${s.missingAllergen} yayındaki üründe alerjen bilgisi boş.`, href: "/admin/urunler" },
    s.draftFaq > 0 && { text: `${s.draftFaq} SSS cevabı onay bekliyor (sitede görünmez).`, href: "/admin/sss" },
    localAdmins > 0 && { text: `${localAdmins} yönetici hesabının e-postası geçici (.local). Gerçek bir e-posta adresiyle değiştirin.`, href: "/admin/kullanicilar" },
    !settings.orders.enabled && { text: "Sitede online sipariş kapalı veya eksik ayar var (bölge, saat aralığı, sözleşmeler, satıcı bilgileri).", href: "/admin/magaza" },
    emptyLegal.length > 0 && { text: `${emptyLegal.length} yasal sayfa boş: ${emptyLegal.map((p) => p.title).join(", ")}.`, href: "/admin/yasal" },
    !settings.seller.name && { text: "Satıcı bilgileri (unvan, vergi, adres, sicil, ETBİS) girilmedi; site altında gösterilmesi gerekir.", href: "/admin/magaza" },
  ].filter(Boolean) as { text: string; href: string }[];

  return (
    <>
      <div className="mb-6">
        <h1 className="font-display text-[28px] font-semibold text-forest-900">Hoş geldiniz</h1>
        <p className="mt-1 text-sm text-ink-600">Mağazanızın son 30 güne ait özeti.</p>
      </div>

      {pending.length > 0 && (
        <section className="mb-6 rounded-panel border border-error/30 bg-white p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 font-bold text-forest-900">
              <ShoppingBag className="h-5 w-5 text-error" aria-hidden /> Onay bekleyen siparişler
            </h2>
            <Link href="/admin/siparisler?durum=PENDING" className="text-sm font-semibold text-forest-900 underline-offset-4 hover:underline">
              Tümü
            </Link>
          </div>
          <ul className="mt-3 divide-y divide-line">
            {pending.map((o) => (
              <li key={o.id}>
                <Link href={`/admin/siparisler/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:bg-cream-100/50">
                  <span className="min-w-0 truncate">
                    <span className="font-bold text-forest-900">{o.number}</span> · {o.customerName} · {o.address.district}
                  </span>
                  <span className="shrink-0 font-semibold">{formatTry(o.total)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sipariş (30 gün)" value={orders30} icon={<ShoppingBag className="h-5 w-5 text-forest-800" />} />
        <Stat label="Teslim edilen (30 gün)" value={delivered30._count._all} hint={delivered30._sum.total ? `${formatTry(Number(delivered30._sum.total))} ciro` : undefined} />
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="WhatsApp tıklaması (7 gün)" value={s.enquiries7} icon={<WhatsAppIcon className="h-6 w-6" />} />
        <Stat label="WhatsApp tıklaması (30 gün)" value={s.enquiries} />
        <Stat label="Toplam ürün" value={s.products} icon={<Package className="h-5 w-5 text-forest-800" />} hint={s.unpublished ? `${s.unpublished} yayında değil` : undefined} />
        <Stat label="Aktif kampanya" value={s.activeCampaigns} hint={s.unavailable ? `${s.unavailable} ürün tükendi` : undefined} />
      </div>

      {todo.length > 0 && (
        <section className="mt-6 rounded-panel border border-gold-400/50 bg-gold-200/30 p-5">
          <h2 className="flex items-center gap-2 font-bold text-forest-900">
            <AlertTriangle className="h-5 w-5 text-gold-600" aria-hidden /> Yapılacaklar
          </h2>
          <ul className="mt-3 space-y-2">
            {todo.map((t) => (
              <li key={t.text}>
                <Link href={t.href} className="inline-flex items-center gap-1.5 text-sm text-ink-900 underline-offset-4 hover:underline">
                  {t.text} <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-6 grid gap-6 lg:grid-cols-5">
        <section className="rounded-panel border border-line bg-white p-5 lg:col-span-3">
          <h2 className="font-bold text-forest-900">Günlük WhatsApp tıklamaları</h2>
          <p className="text-xs text-ink-600">Ziyaretçilerin “WhatsApp’tan sor” bağlantılarına tıklama sayısı (anonim; gerçek sipariş sayısı değildir).</p>
          <div className="mt-4 flex h-40 items-end gap-[3px]" role="img" aria-label={`Son 30 günde toplam ${s.enquiries} tıklama`}>
            {daily.map((d) => (
              <div key={d.date} className="group relative flex-1">
                <div className="w-full rounded-t bg-forest-800/80 group-hover:bg-gold-400" style={{ height: `${Math.max(2, (d.count / max) * 150)}px` }} />
                <span className="pointer-events-none absolute -top-7 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded bg-forest-950 px-2 py-0.5 text-[11px] text-cream-50 group-hover:block">
                  {new Date(d.date).toLocaleDateString("tr-TR", { day: "numeric", month: "short" })}: {d.count}
                </span>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-panel border border-line bg-white p-5 lg:col-span-2">
          <h2 className="font-bold text-forest-900">En çok sorulan ürünler</h2>
          {s.topProducts.length === 0 ? (
            <p className="mt-3 text-sm text-ink-600">Henüz ürün sayfasından WhatsApp tıklaması yok.</p>
          ) : (
            <ol className="mt-3 space-y-2">
              {s.topProducts.map((p, i) => (
                <li key={p.slug} className="flex items-center justify-between gap-3 text-sm">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="w-5 text-ink-600">{i + 1}.</span>
                    <span className="truncate font-medium">{p.name}</span>
                  </span>
                  <span className="font-semibold text-forest-900">{p.count}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-panel border border-line bg-white p-5">
        <h2 className="font-bold text-forest-900">Son işlemler</h2>
        {s.recent.length === 0 ? (
          <p className="mt-3 text-sm text-ink-600">Henüz işlem yok.</p>
        ) : (
          <ul className="mt-3 divide-y divide-line">
            {s.recent.map((r) => (
              <li key={r.id} className="flex flex-wrap items-baseline justify-between gap-2 py-2 text-sm">
                <span>
                  <span className="font-semibold">{r.actor}</span>
                  {r.via === "mcp" && <span className="ml-1 rounded bg-gold-400/20 px-1.5 text-[11px] font-semibold text-gold-600">MCP</span>} {ENTITY_LABELS[r.entity] ?? r.entity} {ACTION_LABELS[r.action] ?? r.action}: <span className="text-ink-600">{r.summary}</span>
                </span>
                <time className="text-xs text-ink-600" dateTime={r.createdAt}>
                  {new Date(r.createdAt).toLocaleString("tr-TR", { dateStyle: "short", timeStyle: "short" })}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Stat({ label, value, icon, hint }: { label: string; value: number; icon?: React.ReactNode; hint?: string }) {
  return (
    <div className="rounded-panel border border-line bg-white p-4">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-ink-600">{label}</p>
        {icon}
      </div>
      <p className="mt-2 font-display text-3xl font-semibold text-forest-900">{value.toLocaleString("tr-TR")}</p>
      {hint && <p className="mt-1 text-xs text-ink-600">{hint}</p>}
    </div>
  );
}
