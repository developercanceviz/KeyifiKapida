// WhatsApp links. The number comes from store settings (database), passed in by the caller.

export function whatsappUrl(number: string, message?: string): string {
  const digits = number.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const GENERIC_MESSAGE = "Merhaba, Keyf-i Kuruyemiş hakkında bilgi almak istiyorum.";

export function productMessage(productName: string, variantLabel?: string): string {
  const item = variantLabel ? `${productName} (${variantLabel})` : productName;
  return `Merhaba, Keyf-i Kuruyemiş’ten ${item} hakkında bilgi almak ve sipariş vermek istiyorum.`;
}

export function categoryMessage(categoryName: string): string {
  return `Merhaba, Keyf-i Kuruyemiş’teki ${categoryName} çeşitleri hakkında bilgi almak istiyorum.`;
}
