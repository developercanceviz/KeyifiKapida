"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Copy, Trash2, Upload } from "lucide-react";
import { deleteMediaAction, updateMediaAltAction } from "@/app/admin/actions";
import { uploadFiles } from "./ImagePicker";
import { btn, confirmDanger, useToast } from "./ui";

interface M {
  id: string;
  url: string;
  alt: string;
  width: number | null;
  height: number | null;
  size: number | null;
}

export function MediaManager({ media }: { media: M[] }) {
  const router = useRouter();
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [, start] = useTransition();
  const [alts, setAlts] = useState<Record<string, string>>({});

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      await uploadFiles(files);
      toast("ok", "Yüklendi.");
      router.refresh();
    } catch (e) {
      toast("error", e instanceof Error ? e.message : "Yükleme başarısız.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        onFiles(e.dataTransfer.files);
      }}
    >
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <button type="button" className={btn.primary} onClick={() => fileRef.current?.click()} disabled={busy}>
          <Upload className="h-4 w-4" /> {busy ? "Yükleniyor…" : "Görsel yükle"}
        </button>
        <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
        <p className="text-sm text-ink-600">{media.length} görsel · Dosyaları buraya sürükleyebilirsiniz. Otomatik WebP’ye çevrilir (en fazla 1600 px).</p>
      </div>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {media.map((m) => (
          <li key={m.id} className="overflow-hidden rounded-panel border border-line bg-white">
            <span className="relative block aspect-square bg-cream-100">
              <Image src={m.url} alt={m.alt} fill sizes="(max-width:640px) 50vw, 25vw" className="object-cover" />
            </span>
            <div className="space-y-2 p-3">
              <input
                value={alts[m.id] ?? m.alt}
                onChange={(e) => setAlts({ ...alts, [m.id]: e.target.value })}
                onBlur={() => {
                  const val = alts[m.id];
                  if (val === undefined || val === m.alt) return;
                  start(async () => {
                    const r = await updateMediaAltAction(m.id, val);
                    if (r.ok) toast("ok", "Açıklama kaydedildi.");
                    else toast("error", r.error);
                  });
                }}
                placeholder="Açıklama (alt metin)"
                aria-label="Görsel açıklaması"
                className="w-full rounded-md border border-line px-2 py-1.5 text-xs"
              />
              <div className="flex items-center justify-between text-[11px] text-ink-600">
                <span>
                  {m.width && m.height ? `${m.width}×${m.height}` : "—"}
                  {m.size ? ` · ${Math.round(m.size / 1024)} KB` : ""}
                </span>
                <span className="flex">
                  <button
                    type="button"
                    className={btn.ghost}
                    aria-label="Adresi kopyala"
                    title="Adresi kopyala"
                    onClick={() => {
                      navigator.clipboard?.writeText(m.url.startsWith("/") ? `${location.origin}${m.url}` : m.url);
                      toast("ok", "Görsel adresi kopyalandı.");
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    className={`${btn.ghost} text-error`}
                    aria-label="Sil"
                    title="Sil"
                    onClick={() =>
                      confirmDanger("Bu görsel silinsin mi?") &&
                      start(async () => {
                        const r = await deleteMediaAction(m.id);
                        if (r.ok) {
                          toast("ok", "Görsel silindi.");
                          router.refresh();
                        } else toast("error", r.error);
                      })
                    }
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
