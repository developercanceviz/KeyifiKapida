// Admin video uploads go straight from the browser to Vercel Blob (files are too
// large for a function body). This route only issues a short-lived upload token
// to a signed-in admin, limited to video types, size and the videos/ folder.
import { NextResponse } from "next/server";
import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { getAdmin } from "@/lib/auth/server";
import { MAX_VIDEO_BYTES, VIDEO_TYPES } from "@/lib/catalog/media";

export async function POST(request: Request) {
  if (!process.env.BLOB_READ_WRITE_TOKEN) return NextResponse.json({ error: "Video yüklemek için BLOB_READ_WRITE_TOKEN ayarlanmalı." }, { status: 503 });
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!(await getAdmin())) throw new Error("Oturum gerekli.");
        if (!/^videos\/[a-z0-9-]{1,80}\.(mp4|webm|mov)$/.test(pathname)) throw new Error("Geçersiz dosya adı.");
        return { allowedContentTypes: VIDEO_TYPES, maximumSizeInBytes: MAX_VIDEO_BYTES, addRandomSuffix: true, validUntil: Date.now() + 15 * 60_000 };
      },
    });
    return NextResponse.json(result);
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Yükleme başarısız.";
    return NextResponse.json({ error: msg }, { status: msg === "Oturum gerekli." ? 401 : 400 });
  }
}
