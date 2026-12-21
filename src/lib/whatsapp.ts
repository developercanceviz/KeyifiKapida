// WhatsApp links. The number comes from store settings (database), passed in by the caller.

export function whatsappUrl(number: string, message?: string): string {
  const digits = number.replace(/\D/g, "");
  const base = `https://wa.me/${digits}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const GENERIC_MESSAGE = "Merhaba, Keyfi Kapıda hakkında bilgi almak istiyorum.";

export function productMessage(productName: string, variantLabel?: string): string {
  const item = variantLabel ? `${productName} (${variantLabel})` : productName;
  return `Merhaba, Keyfi Kapıda’dan ${item} hakkında bilgi almak ve sipariş vermek istiyorum.`;
}

export function categoryMessage(categoryName: string): string {
  return `Merhaba, Keyfi Kapıda’daki ${categoryName} çeşitleri hakkında bilgi almak istiyorum.`;
}
