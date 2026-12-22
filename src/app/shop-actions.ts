"use server";

/**
 * Storefront server actions: buyer accounts, cart pricing, checkout, account pages.
 * Every account/order action re-reads the buyer from the database (getCustomer).
 */
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import * as reviews from "@/lib/reviews/service";
import { prisma } from "@/lib/db";
import { ZodError } from "zod";
import {
  changeCustomerPassword,
  clearCustomerCookies,
  clientIp,
  createResetToken,
  getCustomer,
  loginCustomer,
  registerCustomer,
  resetPasswordWithToken,
} from "@/lib/customer/auth";
import * as orders from "@/lib/orders/service";
import { normalizePhone } from "@/lib/customer/auth";
import { mailEnabled, sendMail } from "@/lib/mail";
import { getSiteUrl } from "@/lib/site";
import { safeNextPath } from "@/lib/customer/paths";
import { availableDays } from "@/lib/delivery/service";
import type { DayOption } from "@/lib/delivery/shared";
import { getProducts } from "@/lib/catalog";
import type { Product } from "@/lib/catalog/types";

export type ShopResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

function fail(e: unknown): { ok: false; error: string } {
  if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
  if (e instanceof ZodError) return { ok: false, error: e.issues.map((i) => i.message).join(" ") };
  if (e instanceof orders.OrderError || e instanceof reviews.ReviewError || (e instanceof Error && /şifre|Şifre/.test(e.message))) return { ok: false, error: e.message };
  console.error("[shop]", e);
  return { ok: false, error: "Beklenmeyen bir hata oluştu. Lütfen tekrar deneyin." };
}

const safeNext = (v: FormDataEntryValue | null) => safeNextPath(v == null ? null : String(v));

// ─── Auth ───────────────────────────────────────────────────────────

export async function registerAction(_: unknown, form: FormData): Promise<{ error?: string }> {
  const r = await registerCustomer({
    name: form.get("name"),
    email: form.get("email"),
    phone: form.get("phone"),
    password: form.get("password"),
    kvkk: form.get("kvkk") === "on",
    terms: form.get("terms") === "on",
  });
  if (!r.ok) return { error: r.message };
  redirect(safeNext(form.get("next")));
}

export async function customerLoginAction(_: unknown, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "E-posta ve şifre gerekli." };
  const r = await loginCustomer(email, password);
  if (!r.ok) return { error: r.message };
  redirect(safeNext(form.get("next")));
}

export async function customerLogoutAction() {
  clearCustomerCookies();
  redirect("/");
}

export async function requestResetAction(_: unknown, form: FormData): Promise<{ done?: boolean; error?: string }> {
  if (!mailEnabled()) return { error: "E-posta gönderimi henüz etkin değil. Şifrenizi sıfırlamak için lütfen WhatsApp üzerinden mağazamıza yazın." };
  const email = String(form.get("email") ?? "");
  const t = await createResetToken(email);
  const site = getSiteUrl();
  if (t && site) {
    await sendMail(
      t.customer.email,
      "Şifre sıfırlama — Keyfi Kapıda",
      `Merhaba ${t.customer.name},\n\nŞifrenizi sıfırlamak için bu bağlantıyı 1 saat içinde açın:\n${site}/sifre-sifirla?token=${t.token}\n\nBu isteği siz yapmadıysanız bu e-postayı yok sayabilirsiniz.`,
    );
  }
  // Same answer whether or not the e-mail exists (no account enumeration).
  return { done: true };
}

export async function resetPasswordAction(_: unknown, form: FormData): Promise<{ error?: string }> {
  const password = String(form.get("password") ?? "");
  if (password !== String(form.get("password2") ?? "")) return { error: "Şifreler eşleşmiyor." };
  const r = await resetPasswordWithToken(String(form.get("token") ?? ""), password);
  if (!r.ok) return { error: r.message };
  redirect("/hesabim?sifre=yenilendi");
}

// ─── Cart & checkout ────────────────────────────────────────────────

export async function quoteCartAction(
  items: orders.CartItemInput[],
  dest?: orders.QuoteDestination | null,
  opts?: Pick<orders.QuoteOptions, "pickup" | "couponCode" | "giftWrap" | "phone">,
): Promise<ShopResult<orders.Quote>> {
  try {
    const c = opts?.couponCode ? await getCustomer() : null;
    // Same phone key as placeOrder uses, so "first order only" / "once per buyer" is known before Onayla.
    const phone = opts?.couponCode && opts.phone ? normalizePhone(opts.phone) : null;
    return { ok: true, data: await orders.quoteCart(items, dest, { pickup: opts?.pickup, couponCode: opts?.couponCode, giftWrap: opts?.giftWrap, customerId: c?.id, phone }) };
  } catch (e) {
    return fail(e);
  }
}

/** Bookable delivery days and slots (refreshed while the checkout page is open). */
export async function deliveryDaysAction(): Promise<ShopResult<DayOption[]>> {
  try {
    return { ok: true, data: await availableDays() };
  } catch (e) {
    return fail(e);
  }
}

/** Members and guests. Returns where to send the buyer next. */
export async function placeOrderAction(input: orders.PlaceOrderInput): Promise<ShopResult<{ number: string; redirect: string }>> {
  try {
    const c = await getCustomer();
    if (!c && !input.guest) return { ok: false, error: "Oturumunuz sona erdi. Lütfen tekrar giriş yapın veya üye olmadan devam edin." };
    const o = await orders.placeOrder(c, c ? { ...input, guest: undefined } : input, { ip: clientIp() });
    const redirectTo = c ? `/hesabim/siparisler/${o.seq}?yeni=1` : `/siparis-takip/${o.accessToken}?yeni=1`;
    return { ok: true, data: { number: o.number, redirect: redirectTo } };
  } catch (e) {
    return fail(e);
  }
}

export async function cancelGuestOrderAction(token: string): Promise<ShopResult> {
  try {
    await orders.cancelOrderByToken(token);
    return { ok: true, message: "Siparişiniz iptal edildi." };
  } catch (e) {
    return fail(e);
  }
}

// ─── Account ────────────────────────────────────────────────────────

async function me() {
  const c = await getCustomer();
  if (!c) redirect("/giris");
  return c;
}

export async function cancelOrderAction(seq: number): Promise<ShopResult> {
  try {
    await orders.cancelOrderByCustomer((await me()).id, seq);
    return { ok: true, message: "Siparişiniz iptal edildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveAddressAction(input: orders.AddressInput, id?: string): Promise<ShopResult> {
  try {
    await orders.saveAddress((await me()).id, input, id);
    return { ok: true, message: "Adres kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteAddressAction(id: string): Promise<ShopResult> {
  try {
    await orders.deleteAddress((await me()).id, id);
    return { ok: true, message: "Adres silindi." };
  } catch (e) {
    return fail(e);
  }
}

export async function updateProfileAction(input: { name: string; phone: string }): Promise<ShopResult> {
  try {
    await orders.updateProfile((await me()).id, input);
    return { ok: true, message: "Bilgileriniz güncellendi." };
  } catch (e) {
    return fail(e);
  }
}

export async function changePasswordAction(current: string, next: string): Promise<ShopResult> {
  try {
    await changeCustomerPassword((await me()).id, current, next);
    return { ok: true, message: "Şifreniz değiştirildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteAccountAction(confirmText: string): Promise<ShopResult> {
  try {
    if (confirmText.trim().toLocaleUpperCase("tr-TR") !== "SİL") return { ok: false, error: "Onaylamak için kutuya SİL yazın." };
    await orders.deleteCustomerAccount((await me()).id);
    clearCustomerCookies();
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Public catalog data for the browser's favourite slugs, in the saved order. */
export async function favoriteProductsAction(slugs: unknown): Promise<Product[]> {
  if (!Array.isArray(slugs)) return [];
  const wanted = slugs.filter((s): s is string => typeof s === "string").slice(0, 100);
  const bySlug = new Map((await getProducts()).map((p) => [p.slug, p]));
  return wanted.map((s) => bySlug.get(s)).filter((p): p is Product => !!p);
}

// ─── Reviews, stock alerts, saved addresses ─────────────────────────

/** Rate a product from a delivered order: members by order number, guests by their tracking link. */
export async function submitReviewAction(
  ref: { seq: number } | { token: string },
  input: { productId: string; rating: number; text: string },
): Promise<ShopResult> {
  try {
    const order =
      "token" in ref
        ? await orders.getOrderByToken(ref.token)
        : await orders.getCustomerOrder((await me()).id, ref.seq);
    if (!order) return { ok: false, error: "Sipariş bulunamadı." };
    const r = await reviews.submitReview(order.id, input);
    const p = await prisma.product.findUnique({ where: { id: r.productId }, select: { slug: true } });
    revalidatePath("/", "layout");
    if (p) revalidatePath(`/urun/${p.slug}`);
    return { ok: true, message: "Yorumunuz yayınlandı. Teşekkürler!" };
  } catch (e) {
    return fail(e);
  }
}

export async function stockAlertAction(input: { slug: string; variant?: string; contact: string }): Promise<ShopResult> {
  try {
    await reviews.createStockAlert(input, clientIp());
    return { ok: true, message: "Ürün gelince size haber vereceğiz." };
  } catch (e) {
    return fail(e);
  }
}

/** Saved addresses of the signed-in buyer (empty for visitors). */
export async function myAddressesAction(): Promise<ShopResult<Awaited<ReturnType<typeof orders.listAddresses>>>> {
  try {
    const c = await getCustomer();
    return { ok: true, data: c ? await orders.listAddresses(c.id) : [] };
  } catch (e) {
    return fail(e);
  }
}
