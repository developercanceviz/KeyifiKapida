// Optional transactional e-mail via Resend's HTTP API (no SDK).
// Without RESEND_API_KEY and MAIL_FROM every call is a no-op that returns false,
// and the site falls back to on-screen / WhatsApp messages.

export const mailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.MAIL_FROM);

export async function sendMail(to: string, subject: string, text: string): Promise<boolean> {
  if (!mailEnabled() || !to) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from: process.env.MAIL_FROM, to: [to], subject, text }),
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) console.error("[mail] send failed", res.status, await res.text().catch(() => ""));
    return res.ok;
  } catch (e) {
    console.error("[mail] send error", e);
    return false;
  }
}
