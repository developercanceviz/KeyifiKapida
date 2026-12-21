// Buyer accounts: register, login (bcrypt + rate limit), session, password reset.
// Separate cookie and signing scope from the admin session.
import { createHash, randomBytes } from "crypto";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { compare, hash } from "bcryptjs";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { CUSTOMER_COOKIE, CUSTOMER_HINT_COOKIE, CUSTOMER_TTL_SECONDS, signCustomerSession, verifyCustomerSession } from "@/lib/auth/session";

export interface CustomerDTO {
  id: string;
  email: string;
  name: string;
  phone: string;
}

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;
const DUMMY_HASH = "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva";

export function clientIp(): string {
  const h = headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

/** Turkish mobile/landline → digits with country code, e.g. 905xxxxxxxxx. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/\D/g, "");
  if (d.startsWith("00")) d = d.slice(2);
  if (d.startsWith("0")) d = "90" + d.slice(1);
  if (d.length === 10) d = "90" + d;
  return /^90\d{10}$/.test(d) ? d : null;
}

export const formatPhone = (d: string) => (/^90\d{10}$/.test(d) ? `0${d.slice(2, 5)} ${d.slice(5, 8)} ${d.slice(8, 10)} ${d.slice(10)}` : d);

export const passwordRule = z.string().min(8, "Şifre en az 8 karakter olmalı.").max(200);

export const registerInput = z.object({
  name: z.string().trim().min(3, "Ad soyad en az 3 karakter olmalı.").max(80),
  email: z.string().trim().toLowerCase().email("Geçerli bir e-posta adresi girin.").max(160),
  phone: z
    .string()
    .trim()
    .transform((v, ctx) => {
      const n = normalizePhone(v);
      if (!n) ctx.addIssue({ code: "custom", message: "Geçerli bir telefon numarası girin (ör. 05xx xxx xx xx)." });
      return n ?? "";
    }),
  password: passwordRule,
  kvkk: z.literal(true, { errorMap: () => ({ message: "Devam etmek için aydınlatma metnini onaylayın." }) }),
  terms: z.literal(true, { errorMap: () => ({ message: "Devam etmek için Üyelik Sözleşmesi’ni kabul edin." }) }),
});

async function setSessionCookies(c: { id: string; sessionVersion: number }) {
  const token = await signCustomerSession({ uid: c.id, ver: c.sessionVersion });
  const base = { secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: CUSTOMER_TTL_SECONDS };
  cookies().set(CUSTOMER_COOKIE, token, { ...base, httpOnly: true });
  cookies().set(CUSTOMER_HINT_COOKIE, "1", { ...base, httpOnly: false });
}

export function clearCustomerCookies() {
  cookies().delete(CUSTOMER_COOKIE);
  cookies().delete(CUSTOMER_HINT_COOKIE);
}

/** Signed-in buyer, re-validated against the database, or null. */
export async function getCustomer(): Promise<CustomerDTO | null> {
  const s = await verifyCustomerSession(cookies().get(CUSTOMER_COOKIE)?.value);
  if (!s) return null;
  const c = await prisma.customer.findUnique({ where: { id: s.uid } });
  if (!c || !c.isActive || c.sessionVersion !== s.ver) return null;
  return { id: c.id, email: c.email, name: c.name, phone: c.phone };
}

export async function requireCustomer(next = "/hesabim"): Promise<CustomerDTO> {
  const c = await getCustomer();
  if (!c) redirect(`/giris?next=${encodeURIComponent(next)}`);
  return c;
}

async function tooManyFailures(keys: string[]) {
  const since = new Date(Date.now() - WINDOW_MS);
  const failures = await prisma.loginAttempt.count({ where: { success: false, createdAt: { gte: since }, key: { in: keys } } });
  return failures >= MAX_FAILURES * 2;
}

export async function registerCustomer(raw: unknown): Promise<{ ok: true } | { ok: false; message: string }> {
  const parsed = registerInput.safeParse(raw);
  if (!parsed.success) return { ok: false, message: parsed.error.issues.map((i) => i.message).join(" ") };
  const input = parsed.data;
  const ipKey = `c:reg:${clientIp()}`;
  // Throttle account creation per IP (10 per 15 min).
  const recent = await prisma.loginAttempt.count({ where: { key: ipKey, createdAt: { gte: new Date(Date.now() - WINDOW_MS) } } });
  if (recent >= 10) return { ok: false, message: "Çok fazla deneme yapıldı. Lütfen biraz sonra tekrar deneyin." };
  await prisma.loginAttempt.create({ data: { key: ipKey, success: true } });

  if (await prisma.customer.findUnique({ where: { email: input.email } })) {
    return { ok: false, message: "Bu e-posta adresiyle zaten bir hesap var. Giriş yapın veya şifrenizi sıfırlayın." };
  }
  const c = await prisma.customer.create({
    data: { email: input.email, name: input.name, phone: input.phone, passwordHash: await hash(input.password, 12), kvkkAcceptedAt: new Date(), lastLoginAt: new Date() },
  });
  await setSessionCookies(c);
  return { ok: true };
}

export async function loginCustomer(emailRaw: string, password: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const email = emailRaw.trim().toLowerCase();
  const keys = [`c:e:${email}`, `c:ip:${clientIp()}`];
  if (await tooManyFailures(keys)) return { ok: false, message: "Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin." };

  const c = await prisma.customer.findUnique({ where: { email } });
  const valid = await compare(password, c?.passwordHash ?? DUMMY_HASH);
  const success = !!c && c.isActive && valid;
  await prisma.loginAttempt.createMany({ data: keys.map((key) => ({ key, success })) });
  if (!success) return { ok: false, message: c && !c.isActive && valid ? "Hesabınız kapatılmış. Lütfen mağazamızla iletişime geçin." : "E-posta veya şifre hatalı." };

  await prisma.customer.update({ where: { id: c!.id }, data: { lastLoginAt: new Date() } });
  await setSessionCookies(c!);
  return { ok: true };
}

export async function changeCustomerPassword(customerId: string, current: string, next: string) {
  const c = await prisma.customer.findUniqueOrThrow({ where: { id: customerId } });
  if (!(await compare(current, c.passwordHash))) throw new Error("Mevcut şifre hatalı.");
  const pw = passwordRule.parse(next);
  const updated = await prisma.customer.update({ where: { id: c.id }, data: { passwordHash: await hash(pw, 12), sessionVersion: { increment: 1 } } });
  await setSessionCookies(updated);
}

// ─── Password reset (e-mail link) ───────────────────────────────────

const sha = (t: string) => createHash("sha256").update(t).digest("hex");

/** Creates a 1-hour reset token. Returns null for unknown/inactive e-mails (caller shows the same message either way). */
export async function createResetToken(emailRaw: string): Promise<{ token: string; customer: { email: string; name: string } } | null> {
  const email = emailRaw.trim().toLowerCase();
  const key = `c:reset:${clientIp()}`;
  const recent = await prisma.loginAttempt.count({ where: { key, createdAt: { gte: new Date(Date.now() - WINDOW_MS) } } });
  await prisma.loginAttempt.create({ data: { key, success: true } });
  if (recent >= 5) return null;
  const c = await prisma.customer.findUnique({ where: { email } });
  if (!c || !c.isActive) return null;
  const token = randomBytes(32).toString("base64url");
  await prisma.passwordResetToken.create({ data: { customerId: c.id, tokenHash: sha(token), expiresAt: new Date(Date.now() + 60 * 60 * 1000) } });
  return { token, customer: { email: c.email, name: c.name } };
}

export async function resetPasswordWithToken(token: string, password: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const pw = passwordRule.safeParse(password);
  if (!pw.success) return { ok: false, message: pw.error.issues[0].message };
  const row = await prisma.passwordResetToken.findUnique({ where: { tokenHash: sha(token) }, include: { customer: true } });
  if (!row || row.usedAt || row.expiresAt < new Date() || !row.customer.isActive) {
    return { ok: false, message: "Bağlantı geçersiz veya süresi dolmuş. Lütfen yeni bir sıfırlama bağlantısı isteyin." };
  }
  const [, updated] = await prisma.$transaction([
    prisma.passwordResetToken.update({ where: { id: row.id }, data: { usedAt: new Date() } }),
    prisma.customer.update({ where: { id: row.customerId }, data: { passwordHash: await hash(pw.data, 12), sessionVersion: { increment: 1 } } }),
  ]);
  await setSessionCookies(updated);
  return { ok: true };
}

/** Admin-set temporary password (when e-mail sending is not configured). Ends the buyer's sessions. */
export async function setCustomerPasswordByAdmin(customerId: string, password: string) {
  const pw = passwordRule.parse(password);
  await prisma.customer.update({ where: { id: customerId }, data: { passwordHash: await hash(pw, 12), sessionVersion: { increment: 1 } } });
}
