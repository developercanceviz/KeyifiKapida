"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { ArrowDown, ArrowUp, Clapperboard, ImagePlus, Library, Play, Trash2, Upload, X, Youtube } from "lucide-react";
import { upload } from "@vercel/blob/client";
import { MAX_VIDEO_BYTES, VIDEO_TYPES, youtubeId, youtubeThumb, type MediaKind } from "@/lib/catalog/media";
import { btn, useToast } from "./ui";

export interface MediaItem {
  id: string;
  url: string;
  alt: string;
}
export interface PickedImage {
  src: string;
  alt: string;
  /** Products only: photo, uploaded video or YouTube link */
  type?: MediaKind;
  poster?: string | null;
}

/** First frame (≈1 s in) of a local video file as a JPEG, for the video's cover image. */
async function videoFrame(file: File): Promise<File | null> {
  const url = URL.createObjectURL(file);
  try {
    const v = document.createElement("video");
    v.muted = true;
    v.playsInline = true;
    v.preload = "auto";
    v.src = url;
    await new Promise<void>((res, rej) => {
      v.onloadeddata = () => res();
      v.onerror = () => rej(new Error("video"));
    });
    v.currentTime = Math.min(1, (v.duration || 2) / 2);
    await new Promise<void>((res) => (v.onseeked = () => res()));
    const scale = Math.min(1, 1280 / (v.videoWidth || 1280));
    const c = document.createElement("canvas");
    c.width = Math.round((v.videoWidth || 1280) * scale);
    c.height = Math.round((v.videoHeight || 720) * scale);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((res) => c.toBlob(res, "image/jpeg", 0.85));
    return blob ? new File([blob], `${file.name.replace(/\.[^.]+$/, "")}-kapak.jpg`, { type: "image/jpeg" }) : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const safeName = (n: string) =>
  n
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "video";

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
  allowVideo = false,
}: {
  value: PickedImage[];
  onChange: (v: PickedImage[]) => void;
  media: MediaItem[];
  max?: number;
  label?: string;
  /** Product gallery: also accept uploaded videos and YouTube links */
  allowVideo?: boolean;
}) {
  const toast = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState<number | null>(null);
  const [yt, setYt] = useState<string | null>(null);

  const onVideo = async (file: File | undefined) => {
    if (!file) return;
    if (videoRef.current) videoRef.current.value = "";
    if (value.length >= max) return toast("error", `En fazla ${max} görsel/video eklenebilir.`);
    if (!VIDEO_TYPES.includes(file.type)) return toast("error", "Video MP4, WebM veya MOV olmalı.");
    if (file.size > MAX_VIDEO_BYTES) return toast("error", `Video en fazla ${Math.round(MAX_VIDEO_BYTES / 1024 / 1024)} MB olabilir. Daha kısa bir video seçin.`);
    setBusy(true);
    setProgress(0);
    try {
      const ext = file.type === "video/webm" ? "webm" : file.type === "video/quicktime" ? "mov" : "mp4";
      const [blob, frame] = await Promise.all([
        upload(`videos/${safeName(file.name)}.${ext}`, file, {
          access: "public",
          handleUploadUrl: "/api/admin/video-upload",
          contentType: file.type,
          multipart: file.size > 8 * 1024 * 1024,
          onUploadProgress: (p) => setProgress(Math.round(p.percentage)),
        }),
        videoFrame(file),
      ]);
      let poster: string | null = null;
      if (frame) poster = (await uploadFiles([frame], "Video kapağı").catch(() => []))[0]?.url ?? null;
      onChange([...value, { src: blob.url, alt: "", type: "video", poster }]);
      toast("ok", "Video yüklendi. Açıklama eklemeyi unutmayın; ürünü kaydedin.");
    } catch (e) {
      toast("error", e instanceof Error ? e.message : "Video yüklenemedi.");
    } finally {
      setBusy(false);
      setProgress(null);
    }
  };

  const addYoutube = () => {
    const id = youtubeId(yt ?? "");
    if (!id) return toast("error", "Geçerli bir YouTube bağlantısı yapıştırın (youtube.com/watch?v=… veya youtu.be/…).");
    if (value.length >= max) return toast("error", `En fazla ${max} görsel/video eklenebilir.`);
    onChange([...value, { src: `https://www.youtube.com/watch?v=${id}`, alt: "", type: "youtube", poster: null }]);
    setYt(null);
  };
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
          {label} <span className="font-normal text-ink-600">({value.length}/{max}; ilk fotoğraf kapaktır)</span>
        </p>
        <div className="flex flex-wrap gap-2">
          <button type="button" className={btn.secondary} onClick={() => setLibrary(true)} disabled={value.length >= max}>
            <Library className="h-4 w-4" /> Kütüphaneden
          </button>
          <button type="button" className={btn.secondary} onClick={() => fileRef.current?.click()} disabled={busy || value.length >= max}>
            <Upload className="h-4 w-4" /> {busy ? "Yükleniyor…" : "Yükle"}
          </button>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
          {allowVideo && (
            <>
              <button type="button" className={btn.secondary} onClick={() => videoRef.current?.click()} disabled={busy || value.length >= max}>
                <Clapperboard className="h-4 w-4" /> {progress != null ? `Video %${progress}` : "Video yükle"}
              </button>
              <input ref={videoRef} type="file" accept="video/mp4,video/webm,video/quicktime" hidden onChange={(e) => onVideo(e.target.files?.[0])} aria-label="Video dosyası" />
              <button type="button" className={btn.secondary} onClick={() => setYt("")} disabled={value.length >= max}>
                <Youtube className="h-4 w-4" /> YouTube
              </button>
            </>
          )}
        </div>
      </div>
      {allowVideo && (
        <p className="mb-2 text-xs text-ink-600">Video: MP4, WebM veya MOV, en fazla {Math.round(MAX_VIDEO_BYTES / 1024 / 1024)} MB (15–60 saniyelik kısa video önerilir). Sitede sessiz başlar, dokununca sesi açılır.</p>
      )}
      {yt != null && (
        <div className="mb-3 flex flex-wrap gap-2 rounded-lg border border-line bg-cream-50 p-2">
          <input
            autoFocus
            value={yt}
            onChange={(e) => setYt(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addYoutube();
              }
            }}
            placeholder="https://www.youtube.com/watch?v=… veya https://youtu.be/…"
            aria-label="YouTube bağlantısı"
            className="min-w-[220px] flex-1 rounded-lg border border-line px-3 py-2 text-sm"
          />
          <button type="button" className={btn.primary} onClick={addYoutube}>
            Ekle
          </button>
          <button type="button" className={btn.ghost} onClick={() => setYt(null)} aria-label="Vazgeç">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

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
              <MediaThumb item={img} />
              <input
                value={img.alt}
                onChange={(e) => onChange(value.map((v, j) => (j === i ? { ...v, alt: e.target.value } : v)))}
                placeholder={img.type && img.type !== "image" ? "Videoda ne var? (örn. Fıstığın kavrulması)" : "Görselde ne var? (erişilebilirlik ve Google için)"}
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

/** 64 px preview in the list: photo, video cover with ▶, or YouTube thumbnail. */
function MediaThumb({ item }: { item: PickedImage }) {
  const ytId = item.type === "youtube" ? youtubeId(item.src) : null;
  const cover = item.type === "video" ? item.poster : ytId ? youtubeThumb(ytId) : null;
  return (
    <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-forest-900">
      {!item.type || item.type === "image" ? (
        <Image src={item.src} alt="" fill sizes="64px" className="object-cover" />
      ) : (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {cover && <img src={cover} alt="" className="h-full w-full object-cover opacity-80" />}
          <span className="absolute inset-0 grid place-items-center">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-white/90 text-forest-900">
              <Play className="h-3.5 w-3.5 fill-current" />
            </span>
          </span>
          <span className="absolute inset-x-0 bottom-0 bg-forest-950/80 py-0.5 text-center text-[9px] font-bold uppercase tracking-wide text-white">{item.type === "youtube" ? "YouTube" : "Video"}</span>
        </>
      )}
    </span>
  );
}
