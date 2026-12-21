"use server";

/**
 * Storefront server actions: buyer accounts, cart pricing, checkout, account pages.
 * Every account/order action re-reads the buyer from the database (getCustomer).
 */
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import {
  changeCustomerPassword,
  clearCustomerCookies,
  createResetToken,
  getCustomer,
  loginCustomer,
  registerCustomer,
  resetPasswordWithToken,
} from "@/lib/customer/auth";
import * as orders from "@/lib/orders/service";
import { mailEnabled, sendMail } from "@/lib/mail";
import { getSiteUrl } from "@/lib/site";
import { safeNextPath } from "@/lib/customer/paths";

export type ShopResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

function fail(e: unknown): { ok: false; error: string } {
  if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
  if (e instanceof ZodError) return { ok: false, error: e.issues.map((i) => i.message).join(" ") };
  if (e instanceof orders.OrderError || (e instanceof Error && /şifre|Şifre/.test(e.message))) return { ok: false, error: e.message };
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
      "Şifre sıfırlama — Keyf-i Kuruyemiş",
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

export async function quoteCartAction(items: orders.CartItemInput[]): Promise<ShopResult<orders.Quote>> {
  try {
    return { ok: true, data: await orders.quoteCart(items) };
  } catch (e) {
    return fail(e);
  }
}

export async function placeOrderAction(input: orders.PlaceOrderInput): Promise<ShopResult<{ seq: number; number: string }>> {
  try {
    const c = await getCustomer();
    if (!c) return { ok: false, error: "Oturumunuz sona erdi. Lütfen tekrar giriş yapın." };
    const o = await orders.placeOrder(c, input);
    return { ok: true, data: { seq: o.seq, number: o.number } };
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
