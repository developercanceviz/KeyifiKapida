// Server-side admin auth: login (bcrypt + rate limit), current user, role guards.
// Pattern adapted from ShopLamees adminAuth.ts, but enforced on the server.
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { compare, hash } from "bcryptjs";
import type { AdminRole } from "@prisma/client";
import { prisma } from "@/lib/db";
import { SESSION_COOKIE, SESSION_TTL_SECONDS, signSession, verifySession } from "./session";

export interface AdminUserDTO {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
}

const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60 * 1000;

function clientIp(): string {
  const h = headers();
  return (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "local").trim();
}

/** Returns the signed-in admin, re-validated against the database, or null. */
export async function getAdmin(): Promise<AdminUserDTO | null> {
  const session = await verifySession(cookies().get(SESSION_COOKIE)?.value);
  if (!session) return null;
  const user = await prisma.adminUser.findUnique({
    where: { id: session.uid },
    select: { id: true, email: true, name: true, role: true, isActive: true, sessionVersion: true },
  });
  if (!user || !user.isActive || user.sessionVersion !== session.ver) return null;
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

/** Use at the top of every admin page and server action. */
export async function requireAdmin(role?: AdminRole): Promise<AdminUserDTO> {
  const user = await getAdmin();
  if (!user) redirect("/admin/login");
  if (role === "OWNER" && user.role !== "OWNER") throw new Error("Bu işlem için mağaza sahibi yetkisi gerekir.");
  return user;
}

export async function attemptLogin(emailRaw: string, password: string): Promise<{ ok: true } | { ok: false; message: string }> {
  const email = emailRaw.trim().toLowerCase();
  const ip = clientIp();
  const since = new Date(Date.now() - WINDOW_MS);
  const failures = await prisma.loginAttempt.count({
    where: { success: false, createdAt: { gte: since }, key: { in: [`e:${email}`, `ip:${ip}`] } },
  });
  if (failures >= MAX_FAILURES * 2) {
    return { ok: false, message: "Çok fazla hatalı deneme. Lütfen 15 dakika sonra tekrar deneyin." };
  }

  const user = await prisma.adminUser.findUnique({ where: { email } });
  // Always run bcrypt to keep timing similar for unknown emails.
  const valid = await compare(password, user?.passwordHash ?? "$2a$12$invalidinvalidinvalidinvalidinvalidinvalidinvalidinva");
  const success = !!user && user.isActive && valid;

  await prisma.loginAttempt.createMany({
    data: [
      { key: `e:${email}`, success },
      { key: `ip:${ip}`, success },
    ],
  });
  if (!success) return { ok: false, message: "E-posta veya şifre hatalı." };

  await prisma.adminUser.update({ where: { id: user!.id }, data: { lastLoginAt: new Date() } });
  const token = await signSession({ uid: user!.id, ver: user!.sessionVersion, role: user!.role });
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
  return { ok: true };
}

export function clearSessionCookie() {
  cookies().delete(SESSION_COOKIE);
}

export async function hashPassword(password: string): Promise<string> {
  return hash(password, 12);
}

export async function verifyPassword(password: string, passwordHash: string): Promise<boolean> {
  return compare(password, passwordHash);
}

/** Re-issue the cookie after the user's own sessionVersion changes (e.g. password change). */
export async function reissueSession(userId: string) {
  const u = await prisma.adminUser.findUniqueOrThrow({ where: { id: userId } });
  const token = await signSession({ uid: u.id, ver: u.sessionVersion, role: u.role });
  cookies().set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}
