// Signed session tokens (admin + buyer) (HMAC-SHA256, Web Crypto) — works in middleware (edge) and Node.
// Format: base64url(JSON payload) + "." + base64url(signature)

export const SESSION_COOKIE = "kk_admin";
export const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 hours

export interface SessionPayload {
  uid: string;
  /** AdminUser.sessionVersion at login; bumping it invalidates all sessions. */
  ver: number;
  role: "OWNER" | "STAFF";
  exp: number;
}

const enc = new TextEncoder();

function b64url(bytes: Uint8Array): string {
  let s = "";
  bytes.forEach((b) => (s += String.fromCharCode(b)));
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function fromB64url(s: string): Uint8Array<ArrayBuffer> {
  const pad = s.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((s.length + 3) % 4);
  const bin = atob(pad);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function key(): Promise<CryptoKey> {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 32) throw new Error("AUTH_SECRET must be set (32+ characters).");
  return crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
}

// Admin tokens sign the bare body; other scopes sign "<scope>:" + body, so a
// buyer token can never verify as an admin token (and vice versa).
const signed = (body: string, scope: string) => enc.encode(scope ? `${scope}:${body}` : body);

async function signToken<T extends { exp: number }>(payload: Omit<T, "exp">, ttl: number, scope: string): Promise<string> {
  const full = { ...payload, exp: Math.floor(Date.now() / 1000) + ttl };
  const body = b64url(enc.encode(JSON.stringify(full)));
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", await key(), signed(body, scope)));
  return `${body}.${b64url(sig)}`;
}

async function verifyToken<T extends { uid: string; exp: number }>(token: string | undefined, scope: string): Promise<T | null> {
  if (!token) return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify("HMAC", await key(), fromB64url(sig), signed(body, scope));
    if (!ok) return null;
    const payload = JSON.parse(new TextDecoder().decode(fromB64url(body))) as T;
    if (!payload.uid || typeof payload.exp !== "number" || payload.exp < Date.now() / 1000) return null;
    return payload;
  } catch {
    return null;
  }
}

export const signSession = (payload: Omit<SessionPayload, "exp">) => signToken<SessionPayload>(payload, SESSION_TTL_SECONDS, "");
export const verifySession = (token: string | undefined) => verifyToken<SessionPayload>(token, "");

// ─── Buyer (customer) sessions ──────────────────────────────────────

export const CUSTOMER_COOKIE = "kk_customer";
/** Non-secret hint cookie so static pages can show "Hesabım" instead of "Giriş" without a request. */
export const CUSTOMER_HINT_COOKIE = "kk_cs";
export const CUSTOMER_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days

export interface CustomerSessionPayload {
  uid: string;
  ver: number;
  exp: number;
}

export const signCustomerSession = (payload: Omit<CustomerSessionPayload, "exp">) =>
  signToken<CustomerSessionPayload>(payload, CUSTOMER_TTL_SECONDS, "customer");
export const verifyCustomerSession = (token: string | undefined) => verifyToken<CustomerSessionPayload>(token, "customer");
