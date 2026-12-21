/**
 * Single source of truth for business identity and contact details.
 *
 * VERIFICATION STATUS — everything marked `verified: false` was read from an
 * Instagram profile screenshot (14 Dec 2026) and MUST be confirmed by the owner
 * before launch. Do NOT import anything from keyfikuruyemis.com.tr (Kocaeli;
 * relationship to this Konya shop is unverified).
 *
 * Fields set to `null` are deliberately unknown: the UI hides them instead of
 * guessing (no invented hours, street number, map pin, phone-call line).
 */
export const business = {
  name: "Keyf-i Kuruyemiş",
  tagline: "Kuruyemiş, kahve, lokum, baharat, çikolata ve şekerleme seçkileri.",

  /**
   * Real logo. Put the owner-supplied file in /public/brand/ and set the path,
   * e.g. "/brand/keyfi-kuruyemis-logo.png". While null, a plain text wordmark
   * is shown (never a redrawn logo or "KK" monogram).
   */
  logo: null as null | { src: string; width: number; height: number },

  whatsapp: {
    /** E.164 digits only, used for wa.me links. */
    number: "905434099596",
    display: "+90 543 409 95 96",
    verified: false,
  },
  /** Voice-call line. Unknown whether calls are accepted → hidden. */
  phone: null as null | { tel: string; display: string },
  instagram: {
    handle: "@keyfikuruyemis",
    url: "https://www.instagram.com/keyfikuruyemis/",
    verified: false,
  },
  address: {
    neighbourhood: "Akabe Mah.",
    district: "Karatay",
    city: "Konya",
    /** Street, building no. — unknown. */
    street: null as null | string,
    verified: false,
  },
  /** Google Maps / directions URL to the confirmed pin. Unknown → hidden. */
  mapUrl: null as null | string,
  /** Map embed src for the confirmed pin. Unknown → hidden. */
  mapEmbedUrl: null as null | string,
  /** e.g. [{ days: "Pazartesi – Cumartesi", hours: "09:00 – 21:00" }] */
  openingHours: null as null | { days: string; hours: string }[],
} as const;

export const shortAddress = `${business.address.neighbourhood}, ${business.address.district} / ${business.address.city}`;
