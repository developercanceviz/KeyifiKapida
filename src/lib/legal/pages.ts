// Client-safe list of legal pages and the placeholder renderer for contracts.
import { formatTry } from "@/lib/catalog/query";
import type { SellerInfo } from "@/lib/settings";

export interface LegalSection {
  heading: string;
  body: string[];
}

export const LEGAL_PAGES = [
  { slug: "on-bilgilendirme-formu", title: "Ön Bilgilendirme Formu", checkout: true },
  { slug: "mesafeli-satis-sozlesmesi", title: "Mesafeli Satış Sözleşmesi", checkout: true },
  { slug: "iade-ve-cayma", title: "İade ve Cayma Hakkı" },
  { slug: "teslimat-ve-odeme", title: "Teslimat ve Ödeme" },
  { slug: "kvkk-aydinlatma-metni", title: "KVKK Aydınlatma Metni" },
  { slug: "cerez-politikasi", title: "Çerez Politikası" },
  { slug: "uyelik-sozlesmesi", title: "Üyelik Sözleşmesi" },
  { slug: "gizlilik-politikasi", title: "Gizlilik Politikası" },
] as const;

export type LegalSlug = (typeof LEGAL_PAGES)[number]["slug"];
export const CHECKOUT_DOCS: LegalSlug[] = ["on-bilgilendirme-formu", "mesafeli-satis-sozlesmesi"];
export const legalTitle = (slug: string) => LEGAL_PAGES.find((p) => p.slug === slug)?.title ?? slug;
export const isLegalSlug = (s: string): s is LegalSlug => LEGAL_PAGES.some((p) => p.slug === s);

/** Placeholders usable in the pre-information form and the distance sales contract. */
export const LEGAL_VARIABLES: { key: string; label: string }[] = [
  { key: "SATICI_UNVAN", label: "Satıcı unvanı" },
  { key: "SATICI_ADRES", label: "Satıcı açık adresi" },
  { key: "SATICI_TELEFON", label: "Satıcı telefonu" },
  { key: "SATICI_EPOSTA", label: "Satıcı e-postası" },
  { key: "SATICI_VERGI", label: "Vergi dairesi / no" },
  { key: "SATICI_ODA_SICIL", label: "Oda sicil no" },
  { key: "SATICI_GIDA_KAYIT", label: "Gıda işletme kayıt no" },
  { key: "ALICI_AD", label: "Alıcı adı soyadı" },
  { key: "ALICI_TELEFON", label: "Alıcı telefonu" },
  { key: "ALICI_EPOSTA", label: "Alıcı e-postası" },
  { key: "TESLIMAT_ADRESI", label: "Teslimat adresi" },
  { key: "TESLIMAT_ZAMANI", label: "Teslimat günü ve saati" },
  { key: "URUNLER", label: "Ürün listesi (ad, gramaj, adet, fiyat)" },
  { key: "ARA_TOPLAM", label: "Ürünler toplamı" },
  { key: "TESLIMAT_UCRETI", label: "Teslimat ücreti" },
  { key: "TOPLAM", label: "Ödenecek toplam (KDV dahil)" },
  { key: "ODEME_YONTEMI", label: "Ödeme yöntemi" },
  { key: "SIPARIS_NO", label: "Sipariş numarası" },
  { key: "SIPARIS_TARIHI", label: "Sipariş tarihi" },
];

export type LegalVars = Partial<Record<string, string>>;

/** Replaces {{KEY}} placeholders. Unknown or empty values become "—". */
export function renderLegal(sections: LegalSection[], vars: LegalVars): LegalSection[] {
  const fill = (t: string) => t.replace(/\{\{\s*([A-Z_]+)\s*\}\}/g, (_, k: string) => (vars[k]?.trim() ? vars[k]!.trim() : "—"));
  return sections.map((s) => ({ heading: fill(s.heading), body: s.body.map(fill) }));
}

export function sectionsToText(title: string, sections: LegalSection[]): string {
  return [title.toLocaleUpperCase("tr-TR"), "", ...sections.flatMap((s) => [s.heading, ...s.body, ""])].join("\n").trim();
}

/** Values for {{…}} placeholders in the pre-information form and the sales contract. */
export function contractVars(p: {
  seller: SellerInfo;
  sellerPhone: string;
  buyer: { name: string; phone: string; email: string };
  address: string;
  deliveryWindow: string;
  lines: { name: string; variant: string; qty: number; unitPrice: number | null; lineTotal: number | null }[];
  /** Discount (negative) and gift-wrap rows */
  extras?: { label: string; amount: number }[];
  subtotal: number;
  deliveryFee: number | null;
  total: number;
  payment: string;
  orderNumber?: string;
  orderDate?: string;
}): LegalVars {
  return {
    SATICI_UNVAN: p.seller.name ?? "",
    SATICI_ADRES: p.seller.address ?? "",
    SATICI_TELEFON: p.sellerPhone,
    SATICI_EPOSTA: p.seller.email ?? "",
    SATICI_VERGI: [p.seller.taxOffice, p.seller.taxNumber].filter(Boolean).join(" / "),
    SATICI_ODA_SICIL: p.seller.chamberRegistryNo ?? "",
    SATICI_GIDA_KAYIT: p.seller.foodRegistrationNo ?? "",
    ALICI_AD: p.buyer.name,
    ALICI_TELEFON: p.buyer.phone,
    ALICI_EPOSTA: p.buyer.email,
    TESLIMAT_ADRESI: p.address,
    TESLIMAT_ZAMANI: p.deliveryWindow,
    URUNLER: p.lines
      .map((l) => `${l.name} (${l.variant}) × ${l.qty}${l.unitPrice != null ? ` — birim ${formatTry(l.unitPrice)}, toplam ${formatTry(l.lineTotal ?? 0)}` : ""}`)
      .concat((p.extras ?? []).map((x) => `${x.label}: ${x.amount < 0 ? `-${formatTry(-x.amount)}` : x.amount === 0 ? "Ücretsiz" : formatTry(x.amount)}`))
      .join("; "),
    ARA_TOPLAM: formatTry(p.subtotal),
    TESLIMAT_UCRETI: p.deliveryFee == null ? (p.address.startsWith("Mağazadan") ? "Yok (mağazadan teslim)" : "") : p.deliveryFee === 0 ? "Ücretsiz" : formatTry(p.deliveryFee),
    TOPLAM: formatTry(p.total),
    ODEME_YONTEMI: p.payment,
    SIPARIS_NO: p.orderNumber ?? "Sipariş onaylandığında verilir",
    SIPARIS_TARIHI: p.orderDate ?? new Intl.DateTimeFormat("tr-TR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Istanbul" }).format(new Date()),
  };
}
