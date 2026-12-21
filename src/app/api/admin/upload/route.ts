import { NextResponse } from "next/server";
import { getAdmin } from "@/lib/auth/server";
import { saveImage } from "@/lib/admin/storage";
import { prisma } from "@/lib/db";

export const runtime = "nodejs";

/** Authenticated image upload → WebP → Blob/local → Media row. */
export async function POST(req: Request) {
  // CSRF: only same-origin browser requests.
  const origin = req.headers.get("origin");
  const host = req.headers.get("x-forwarded-host") ?? req.headers.get("host");
  if (!origin || !host || new URL(origin).host !== host) {
    return NextResponse.json({ error: "Geçersiz istek kaynağı." }, { status: 403 });
  }
  const user = await getAdmin();
  if (!user) return NextResponse.json({ error: "Oturum gerekli." }, { status: 401 });

  try {
    const form = await req.formData();
    const files = form.getAll("file").filter((f): f is File => f instanceof File);
    if (files.length === 0) return NextResponse.json({ error: "Dosya seçilmedi." }, { status: 400 });
    if (files.length > 10) return NextResponse.json({ error: "Tek seferde en fazla 10 dosya yükleyin." }, { status: 400 });
    const alt = String(form.get("alt") ?? "").slice(0, 200);
    const saved = [];
    for (const f of files) {
      const m = await saveImage({ data: Buffer.from(await f.arrayBuffer()), filename: f.name, contentType: f.type || undefined, alt });
      saved.push({ id: m.id, url: m.url, alt: m.alt, width: m.width, height: m.height });
    }
    await prisma.auditLog.create({
      data: { actor: user.email, via: "admin", action: "upload", entity: "media", entityId: saved[0].id, summary: `${saved.length} görsel yüklendi` },
    });
    return NextResponse.json({ media: saved });
  } catch (e) {
    const message = e instanceof Error && /sınır|görsel|BLOB/.test(e.message) ? e.message : "Görsel işlenemedi. Dosyanın geçerli bir görsel olduğundan emin olun.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
