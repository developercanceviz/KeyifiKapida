"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, ImagePlus, Library, Trash2, Upload, X } from "lucide-react";
import { btn, useToast } from "./ui";

export interface MediaItem {
  id: string;
  url: string;
  alt: string;
}
export interface PickedImage {
  src: string;
  alt: string;
}

export async function uploadFiles(files: FileList | File[], alt = ""): Promise<MediaItem[]> {
  const fd = new FormData();
  Array.from(files).forEach((f) => fd.append("file", f));
  fd.append("alt", alt);
  const res = await fetch("/api/admin/upload", { method: "POST", body: fd });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error ?? "Yükleme başarısız.");
  return data.media;
}

/** Library modal: choose an existing image. */
export function MediaLibraryDialog({ media, onPick, onClose }: { media: MediaItem[]; onPick: (m: MediaItem) => void; onClose: () => void }) {
  const [q, setQ] = useState("");
  const list = media.filter((m) => !q || `${m.alt} ${m.url}`.toLocaleLowerCase("tr").includes(q.toLocaleLowerCase("tr")));
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Medya kütüphanesi">
      <button type="button" className="absolute inset-0 bg-forest-950/60" aria-label="Kapat" onClick={onClose} />
      <div className="relative flex max-h-[85vh] w-full max-w-3xl flex-col rounded-panel bg-white">
        <div className="flex items-center gap-3 border-b border-line p-4">
          <h2 className="font-bold text-forest-900">Medya kütüphanesi</h2>
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Ara…"
            aria-label="Görsellerde ara"
            className="ml-auto w-48 rounded-lg border border-line px-3 py-1.5 text-sm"
          />
          <button type="button" onClick={onClose} className={btn.ghost} aria-label="Kapat">
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="grid grid-cols-3 gap-3 overflow-y-auto p-4 sm:grid-cols-4 md:grid-cols-5">
          {list.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onPick(m)}
              className="group overflow-hidden rounded-lg border border-line text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-forest-900"
              title={m.alt || m.url}
            >
              <span className="relative block aspect-square bg-cream-100">
                <Image src={m.url} alt="" fill sizes="160px" className="object-cover transition-transform group-hover:scale-105" />
              </span>
              <span className="block truncate px-2 py-1 text-[11px] text-ink-600">{m.alt || m.url.split("/").pop()}</span>
            </button>
          ))}
          {list.length === 0 && <p className="col-span-full py-8 text-center text-sm text-ink-600">Görsel bulunamadı.</p>}
        </div>
      </div>
    </div>
  );
}

/** Ordered list of images with alt text, upload and library pick. */
export function ImagePicker({
  value,
  onChange,
  media,
  max = 8,
  label = "Görseller",
}: {
  value: PickedImage[];
  onChange: (v: PickedImage[]) => void;
  media: MediaItem[];
  max?: number;
  label?: string;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [library, setLibrary] = useState(false);
  const [extra, setExtra] = useState<MediaItem[]>([]);

  const move = (i: number, d: -1 | 1) => {
    const next = [...value];
    const j = i + d;
    if (j < 0 || j >= next.length) return;
    [next[i], next[j]] = [next[j], next[i]];
    onChange(next);
  };

  const onFiles = async (files: FileList | null) => {
    if (!files?.length) return;
    if (value.length + files.length > max) {
      toast("error", `En fazla ${max} görsel eklenebilir.`);
      return;
    }
    setBusy(true);
    try {
      const uploaded = await uploadFiles(files);
      setExtra((l) => [...uploaded, ...l]);
      onChange([...value, ...uploaded.map((m) => ({ src: m.url, alt: m.alt }))]);
      toast("ok", "Görsel yüklendi. Açıklama (alt metin) eklemeyi unutmayın.");
    } catch (e) {
      toast("error", e instanceof Error ? e.message : "Yükleme başarısız.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold text-ink-900">
          {label} <span className="font-normal text-ink-600">({value.length}/{max}; ilk görsel kapaktır)</span>
        </p>
        <div className="flex gap-2">
          <button type="button" className={btn.secondary} onClick={() => setLibrary(true)} disabled={value.length >= max}>
            <Library className="h-4 w-4" /> Kütüphaneden
          </button>
          <button type="button" className={btn.secondary} onClick={() => fileRef.current?.click()} disabled={busy || value.length >= max}>
            <Upload className="h-4 w-4" /> {busy ? "Yükleniyor…" : "Yükle"}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
        </div>
      </div>

      {value.length === 0 ? (
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="flex w-full flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed border-line py-8 text-sm text-ink-600 hover:border-forest-800"
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            onFiles(e.dataTransfer.files);
          }}
        >
          <ImagePlus className="h-6 w-6" aria-hidden />
          Görsel sürükleyin veya tıklayıp seçin (JPG, PNG, WebP, HEIC — otomatik WebP’ye çevrilir)
        </button>
      ) : (
        <ul className="space-y-2">
          {value.map((img, i) => (
            <li key={`${img.src}-${i}`} className="flex items-center gap-3 rounded-lg border border-line p-2">
              <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-cream-100">
                <Image src={img.src} alt="" fill sizes="64px" className="object-cover" />
              </span>
              <input
                value={img.alt}
                onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, alt: e.target.value } : v)))}
                placeholder="Görselde ne var? (erişilebilirlik ve Google için)"
                aria-label={`Görsel ${i + 1} açıklaması`}
                className="min-w-0 flex-1 rounded-lg border border-line px-3 py-2 text-sm"
                maxLength={200}
              />
              <div className="flex shrink-0">
                <button type="button" className={btn.ghost} onClick={() => move(i, -1)} disabled={i === 0} aria-label="Yukarı taşı">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" className={btn.ghost} onClick={() => move(i, 1)} disabled={i === value.length - 1} aria-label="Aşağı taşı">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" className={`${btn.ghost} text-error`} onClick={() => onChange(value.filter((_, j) => j !== i))} aria-label="Kaldır">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {library && (
        <MediaLibraryDialog
          media={[...extra, ...media]}
          onClose={() => setLibrary(false)}
          onPick={(m) => {
            onChange([...value, { src: m.url, alt: m.alt }]);
            setLibrary(false);
          }}
        />
      )}
    </div>
  );
}

/** Single-image variant (category image, hero, logo). */
export function SingleImagePicker({ value, onChange, media, label }: { value: PickedImage | null; onChange: (v: PickedImage | null) => void; media: MediaItem[]; label: string }) {
  return <ImagePicker value={value ? [value] : []} onChange={(v) => onChange(v[0] ?? null)} media={media} max={1} label={label} />;
}
