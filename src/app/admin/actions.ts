"use server";

/**
 * Admin server actions. Every action re-checks the session against the
 * database (requireAdmin) — unlike ShopLamees, whose admin was client-guarded only.
 * Next.js also rejects server-action calls whose Origin differs from the host.
 */
import { redirect } from "next/navigation";
import { ZodError } from "zod";
import { prisma } from "@/lib/db";
import { attemptLogin, clearSessionCookie, hashPassword, reissueSession, requireAdmin, verifyPassword } from "@/lib/auth/server";
import * as svc from "@/lib/admin/services";
import { deleteImage } from "@/lib/admin/storage";
import * as orderSvc from "@/lib/orders/service";
import { setCustomerPasswordByAdmin } from "@/lib/customer/auth";
import * as delivery from "@/lib/delivery/service";
import * as legal from "@/lib/legal/service";
import { revalidatePath } from "next/cache";
import * as reviews from "@/lib/reviews/service";
import * as coupons from "@/lib/orders/coupons";

export type ActionResult<T = undefined> = { ok: true; data?: T; message?: string } | { ok: false; error: string };

function fail(e: unknown): { ok: false; error: string } {
  if (e instanceof ZodError) return { ok: false, error: e.issues.map((i) => i.message).join(" ") };
  if (e && typeof e === "object" && "code" in e && (e as { code: string }).code === "P2002") {
    return { ok: false, error: "Bu değer zaten kullanılıyor (benzersiz olmalı)." };
  }
  // redirect() throws a special error that must propagate.
  if (e && typeof e === "object" && "digest" in e && String((e as { digest: string }).digest).startsWith("NEXT_REDIRECT")) throw e;
  return { ok: false, error: e instanceof Error ? e.message : "Beklenmeyen bir hata oluştu." };
}

async function actor(role?: "OWNER") {
  const user = await requireAdmin(role);
  return { user, actor: { name: user.email, via: "admin" as const } };
}

// ─── Auth ───────────────────────────────────────────────────────────

export async function loginAction(_: unknown, form: FormData): Promise<{ error?: string }> {
  const email = String(form.get("email") ?? "");
  const password = String(form.get("password") ?? "");
  const next = String(form.get("next") ?? "");
  if (!email || !password) return { error: "E-posta ve şifre gerekli." };
  const res = await attemptLogin(email, password);
  if (!res.ok) return { error: res.message };
  redirect(next.startsWith("/admin") && !next.startsWith("//") ? next : "/admin");
}

export async function logoutAction() {
  clearSessionCookie();
  redirect("/admin/login");
}

export async function changeOwnPasswordAction(current: string, next: string): Promise<ActionResult> {
  try {
    const { user, actor: a } = await actor();
    if (next.length < 10) return { ok: false, error: "Yeni şifre en az 10 karakter olmalı." };
    const row = await prisma.adminUser.findUniqueOrThrow({ where: { id: user.id } });
    if (!(await verifyPassword(current, row.passwordHash))) return { ok: false, error: "Mevcut şifre hatalı." };
    await prisma.adminUser.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(next), sessionVersion: { increment: 1 } },
    });
    await prisma.auditLog.create({ data: { actor: a.name, via: "admin", action: "password", entity: "user", entityId: user.id, summary: "Şifre değiştirildi" } });
    await reissueSession(user.id); // other devices are signed out
    return { ok: true, message: "Şifre değiştirildi. Diğer cihazlardaki oturumlar kapatıldı." };
  } catch (e) {
    return fail(e);
  }
}

// ─── Products ───────────────────────────────────────────────────────

export async function saveProductAction(input: svc.ProductInput, id?: string): Promise<ActionResult<{ id: string; slug: string }>> {
  try {
    const { actor: a } = await actor();
    const p = await svc.saveProduct(input, a, id);
    return { ok: true, data: { id: p.id, slug: p.slug }, message: "Ürün kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function quickProductAction(
  id: string,
  change: { status?: "AVAILABLE" | "ENQUIRY" | "UNAVAILABLE"; featured?: boolean; published?: boolean; giftable?: boolean; freshRoasted?: boolean },
): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    if (change.status) await svc.setProductAvailability(id, { status: change.status }, a);
    if (typeof change.featured === "boolean" || typeof change.published === "boolean" || typeof change.giftable === "boolean" || typeof change.freshRoasted === "boolean") {
      const current = await svc.getProductAdmin(id);
      if (!current) return { ok: false, error: "Ürün bulunamadı." };
      await svc.saveProduct(
        {
          ...current,
          featured: change.featured ?? current.featured,
          giftable: change.giftable ?? current.giftable,
          freshRoasted: change.freshRoasted ?? current.freshRoasted,
          published: change.published ?? current.published,
        },
        a,
        id,
      );
    }
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

/** Sale price + dates for one gram option, set from the deal card editor (same checks as the product form). */
export async function setDealSaleAction(
  slug: string,
  variant: string,
  sale: { price: number; startsAt: string | null; endsAt: string | null } | null,
): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    const current = await svc.getProductAdmin(slug);
    if (!current) return { ok: false, error: "Ürün bulunamadı." };
    if (!current.variants.some((v) => v.label === variant)) return { ok: false, error: "Gramaj bulunamadı." };
    await svc.saveProduct(
      {
        ...current,
        variants: current.variants.map((v) =>
          v.label !== variant ? v : { ...v, salePriceTry: sale?.price ?? null, saleStartsAt: sale?.startsAt ?? null, saleEndsAt: sale?.endsAt ?? null },
        ),
      },
      a,
      current.id,
    );
    revalidatePath("/admin/magaza");
    return { ok: true, message: sale ? "İndirim kaydedildi." : "İndirim kaldırıldı." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteProductAction(id: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.deleteProduct(id, a);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ─── Categories ─────────────────────────────────────────────────────

export async function saveCategoryAction(input: svc.CategoryInput, id?: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.saveCategory(input, a, id);
    return { ok: true, message: "Kategori kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.deleteCategory(id, a);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ─── Campaigns ──────────────────────────────────────────────────────

export async function saveCampaignAction(input: svc.CampaignInput, id?: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.saveCampaign(input, a, id);
    return { ok: true, message: "Kampanya kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCampaignAction(id: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.deleteCampaign(id, a);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ─── Coupons ────────────────────────────────────────────────────────

export async function saveCouponAction(input: coupons.CouponInput, id?: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await coupons.saveCoupon(input, a, id);
    return { ok: true, message: "Kupon kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteCouponAction(id: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await coupons.deleteCoupon(id, a);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ─── FAQ ────────────────────────────────────────────────────────────

export async function saveFaqAction(input: svc.FaqInput, id?: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.saveFaq(input, a, id);
    return { ok: true, message: "Soru kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteFaqAction(id: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.deleteFaq(id, a);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ─── Settings ───────────────────────────────────────────────────────

export async function saveSettingsAction(input: svc.SettingsInput): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await svc.updateSettings(input, a);
    return { ok: true, message: "Mağaza bilgileri kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

// ─── Media ──────────────────────────────────────────────────────────

export async function updateMediaAltAction(id: string, alt: string): Promise<ActionResult> {
  try {
    await actor();
    await prisma.media.update({ where: { id }, data: { alt: alt.slice(0, 200) } });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteMediaAction(id: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await deleteImage(id);
    await prisma.auditLog.create({ data: { actor: a.name, via: "admin", action: "delete", entity: "media", entityId: id, summary: "Görsel silindi" } });
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ─── Users & API keys (OWNER only) ──────────────────────────────────

export async function saveUserAction(input: { email: string; name: string; role: "OWNER" | "STAFF"; password?: string; isActive: boolean }, id?: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor("OWNER");
    await svc.saveUser({ ...input, password: input.password || undefined }, a, id);
    return { ok: true, message: "Kullanıcı kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function createApiKeyAction(name: string, scope: "READ" | "WRITE"): Promise<ActionResult<{ token: string }>> {
  try {
    const { user, actor: a } = await actor("OWNER");
    const { token } = await svc.createApiKey(name, scope, user.id, a);
    return { ok: true, data: { token } };
  } catch (e) {
    return fail(e);
  }
}

export async function revokeApiKeyAction(id: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor("OWNER");
    await svc.revokeApiKey(id, a);
    return { ok: true };
  } catch (e) {
    return fail(e);
  }
}

// ─── Orders & customers ─────────────────────────────────────────────


export async function updateOrderStatusAction(id: string, status: string, note?: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await orderSvc.updateOrderStatus(id, { status: status as never, note }, a);
    return { ok: true, message: "Sipariş durumu güncellendi." };
  } catch (e) {
    return fail(e);
  }
}

export async function setOrderNoteAction(id: string, note: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await orderSvc.setOrderAdminNote(id, note, a);
    return { ok: true, message: "Not kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function setCustomerActiveAction(id: string, isActive: boolean): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    await orderSvc.setCustomerActive(id, isActive, a);
    return { ok: true, message: isActive ? "Müşteri hesabı açıldı." : "Müşteri hesabı kapatıldı." };
  } catch (e) {
    return fail(e);
  }
}

/** Owner only: give a locked-out buyer a temporary password (when e-mail reset is not configured). */
export async function setCustomerPasswordAction(id: string, password: string): Promise<ActionResult> {
  try {
    const { actor: a } = await actor("OWNER");
    await setCustomerPasswordByAdmin(id, password);
    const c = await prisma.customer.findUniqueOrThrow({ where: { id }, select: { email: true } });
    await prisma.auditLog.create({ data: { actor: a.name, via: "admin", action: "password", entity: "customer", entityId: id, summary: c.email } });
    return { ok: true, message: "Geçici şifre kaydedildi. Müşteriye iletin ve değiştirmesini isteyin." };
  } catch (e) {
    return fail(e);
  }
}

// ─── Delivery zones, slots, legal pages ─────────────────────────────

async function logged(entity: string, action: string, id: string | null, summary: string) {
  const { actor: a } = await actor();
  await prisma.auditLog.create({ data: { actor: a.name, via: "admin", action, entity, entityId: id, summary: summary.slice(0, 500) } });
  revalidatePath("/", "layout");
}

export async function saveZoneAction(input: delivery.ZoneInput, id?: string): Promise<ActionResult> {
  try {
    await actor();
    const z = await delivery.saveZone(input, id);
    await logged("delivery_zone", id ? "update" : "create", z.id, `${z.name} (${z.fee.toString()} ₺)`);
    return { ok: true, message: "Bölge kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteZoneAction(id: string): Promise<ActionResult> {
  try {
    await actor();
    const z = await delivery.deleteZone(id);
    await logged("delivery_zone", "delete", id, z.name);
    return { ok: true, message: "Bölge silindi." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveSlotAction(input: delivery.SlotInput, id?: string): Promise<ActionResult> {
  try {
    await actor();
    const s = await delivery.saveSlot(input, id);
    await logged("delivery_slot", id ? "update" : "create", s.id, `${s.startTime}–${s.endTime}`);
    return { ok: true, message: "Saat aralığı kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function deleteSlotAction(id: string): Promise<ActionResult> {
  try {
    await actor();
    const s = await delivery.deleteSlot(id);
    await logged("delivery_slot", "delete", id, `${s.startTime}–${s.endTime}`);
    return { ok: true, message: "Saat aralığı silindi." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveScheduleAction(input: { slotCutoffMinutes: number; bookingDaysAhead: number; closedDates: string[] }): Promise<ActionResult> {
  try {
    await actor();
    await delivery.saveSchedule(input);
    await logged("settings", "update", "1", "teslimat takvimi");
    return { ok: true, message: "Teslimat takvimi kaydedildi." };
  } catch (e) {
    return fail(e);
  }
}

export async function saveLegalPageAction(slug: string, input: { updatedLabel?: string; sections: { heading: string; body: string[] }[] }): Promise<ActionResult> {
  try {
    await actor("OWNER");
    const p = await legal.saveLegalPage(slug, input);
    await logged("legal_page", "update", slug, p.title);
    return { ok: true, message: `${p.title} kaydedildi.` };
  } catch (e) {
    return fail(e);
  }
}

// ─── Reviews and stock alerts ───────────────────────────────────────

export async function setReviewPublishedAction(id: string, isPublished: boolean): Promise<ActionResult> {
  try {
    const { actor: a } = await actor();
    const r = await reviews.setReviewPublished(id, isPublished);
    await prisma.auditLog.create({ data: { actor: a.name, via: a.via, action: "update", entity: "review", entityId: id, summary: isPublished ? "Yorum yayında" : "Yorum gizlendi" } });
    revalidatePath("/", "layout");
    void r;
    return { ok: true, message: isPublished ? "Yorum yayında." : "Yorum gizlendi." };
  } catch (e) {
    return fail(e);
  }
}

export async function markStockAlertNotifiedAction(id: string): Promise<ActionResult> {
  try {
    await actor();
    await reviews.markStockAlertNotified(id);
    return { ok: true, message: "Haber verildi olarak işaretlendi." };
  } catch (e) {
    return fail(e);
  }
}
