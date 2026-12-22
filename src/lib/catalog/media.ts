// Client-safe helpers for product gallery items (images, uploaded videos, YouTube).

export type MediaKind = "image" | "video" | "youtube";

export interface GalleryItem {
  type: MediaKind;
  /** Image / video URL, or the YouTube watch URL */
  src: string;
  alt: string;
  /** Video cover image (optional) */
  poster?: string;
}

/** Video files accepted from the admin (uploaded straight to Blob storage). */
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024;

/** 11-character id from youtube.com/watch?v=, youtu.be/, /shorts/ or /embed/ links. */
export function youtubeId(url: string): string | null {
  const m = url.trim().match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

export const youtubeThumb = (id: string) => `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
export const youtubeEmbed = (id: string) => `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0&playsinline=1`;

/** Uploaded videos must live on our Blob store (or /uploads in local development). */
export function isOwnVideoUrl(url: string): boolean {
  return /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/videos\//i.test(url) || /^\/uploads\/videos\//.test(url);
}
