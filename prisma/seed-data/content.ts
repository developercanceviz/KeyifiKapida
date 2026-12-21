/**
 * Editorial content that needs owner approval.
 * Only `approved: true` items render in production builds; drafts are visible
 * in development (marked) so the owner can review them.
 */

export interface Campaign {
  slug: string;
  title: string;
  description: string;
  /** ISO dates. A campaign shows only between start and end. */
  start: string;
  end: string;
  terms: string;
}

/** Owner-approved campaigns only. Empty → "Şu anda aktif kampanya yok". */
export const campaigns: Campaign[] = [];

export interface FaqItem {
  q: string;
  a: string;
  /** true = describes how this website works, or owner has approved the answer. */
  approved: boolean;
}

export const faqGroups: { id: string; title: string; items: FaqItem[] }[] = [
  {
    id: "siparis",
    title: "Sipariş",
    items: [
      {
        q: "Nasıl sipariş verebilirim?",
        a: "Ürün sayfasında gramajı seçip “WhatsApp’tan Sor” düğmesine dokunun. Ürün adı ve gramajı içeren düzenlenebilir bir mesaj açılır; mesajı gönderdiğinizde mağazamız stok ve fiyatı sizinle teyit eder.",
        approved: true,
      },
      {
        q: "WhatsApp’tan mesaj göndermek siparişimin onaylandığı anlamına mı gelir?",
        a: "Hayır. Mesajınız bir bilgi talebidir; sipariş, mağazamız stok ve fiyatı teyit ettikten sonra kesinleşir.",
        approved: true,
      },
    ],
  },
  {
    id: "urunler",
    title: "Ürünler",
    items: [
      {
        q: "Gramaj ve güncel fiyat bilgisini nereden öğrenebilirim?",
        a: "Ürün sayfalarında gramaj seçeneklerini görebilirsiniz. Güncel fiyat ve paket seçenekleri için WhatsApp hattımızdan bilgi alabilirsiniz.",
        approved: true,
      },
      {
        q: "İçerik ve alerjen bilgilerini nerede görebilirim?",
        a: "Onaylanan içerik ve alerjen bilgileri ilgili ürün sayfasında yer alır. Bilgi bulunmayan ürünler için lütfen satın almadan önce WhatsApp’tan sorun.",
        approved: true,
      },
    ],
  },
  {
    id: "teslimat",
    title: "Teslimat",
    items: [
      {
        q: "Teslimat seçenekleri nelerdir?",
        a: "[Mağaza sahibinden teslimat bölgeleri ve koşulları alınacak.]",
        approved: false,
      },
    ],
  },
  {
    id: "magaza",
    title: "Mağaza",
    items: [
      {
        q: "Mağazanız nerede?",
        a: "Mağazamız Akabe Mah., Karatay / Konya’dadır. Açık adres ve yol tarifi için İletişim sayfamıza bakabilir veya WhatsApp’tan sorabilirsiniz.",
        approved: true,
      },
      {
        q: "Çalışma saatleriniz nedir?",
        a: "[Mağaza sahibinden çalışma saatleri alınacak.]",
        approved: false,
      },
    ],
  },
];

export interface LegalSection {
  heading: string;
  body: string[];
}

/**
 * Owner / legal-adviser supplied privacy policy. Empty until provided — the page
 * then shows a short "being prepared" notice and is excluded from indexing.
 * Never fill this with generated legal text.
 */
export const privacyPolicy: { updated: string | null; sections: LegalSection[] } = {
  updated: null,
  sections: [],
};

/** Owner-approved About story paragraphs. Empty → only the factual summary is shown. */
export const aboutStory: string[] = [];

/** Licensed real shop photos for About/Home, e.g. { src: "/images/shop/tezgah.jpg", alt: "…" }. */
export const shopPhotos: { src: string; alt: string }[] = [];

/** Licensed hero photo. Null → decorative hero composition without imagery. */
export const heroImage: { src: string; alt: string } | null = {
  src: "/images/site/hero.webp",
  alt: "Taş tezgâhta kâselerde fıstık, fındık, badem ve kaju; yanında fıstıklı lokum ve Türk kahvesi",
};

/**
 * Illustrative editorial images (styled still lifes, NOT photos of the shop).
 * Used only as decoration on About and Contact. Real shop photos go in
 * `shopPhotos` and take precedence there; the homepage story shows an image
 * only when a real shop photo exists.
 */
export const editorialImages = {
  contact: { src: "/images/site/kahve-kuruyemis-lokum.webp", alt: "Yeşil örtü üzerinde fıstık, badem ve fındık kâseleri; yanında Türk kahvesi ve lokum" },
  about: { src: "/images/site/sofra-kahve-fistik-lokum.webp", alt: "Taş zemin üzerinde Türk kahvesi, güllü lokum ve Antep fıstığı" },
};

/** Home hero headline — matches the selected reference concept (storefront-4). Design-system alternative: “Paylaşılan anların lezzeti”. */
export const HERO_HEADLINE = "Her lokmada keyif";
