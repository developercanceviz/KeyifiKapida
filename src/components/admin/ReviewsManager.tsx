"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markStockAlertNotifiedAction, setReviewPublishedAction } from "@/app/admin/actions";
import { Badge, Card, btn, useToast } from "./ui";

const fmt = (iso: string) => new Date(iso).toLocaleString("tr-TR", { dateStyle: "medium", timeStyle: "short", timeZone: "Europe/Istanbul" });

interface ReviewRow {
  id: string;
  product: string;
  slug: string;
  orderSeq: number;
  author: string;
  rating: number;
  text: string;
  isPublished: boolean;
  createdAt: string;
}
interface AlertRow {
  id: string;
  product: string;
  slug: string;
  productStatus: string;
  variant: string | null;
  contact: string;
  createdAt: string;
}

export function ReviewsManager({ reviews, alerts }: { reviews: ReviewRow[]; alerts: AlertRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<{ ok: boolean; error?: string; message?: string }>) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) return toast("error", r.error ?? "Hata");
      toast("ok", r.message ?? "Kaydedildi.");
      router.refresh();
    });
  return (
    <div className="space-y-6">
      <Card title={`Ürün yorumları (${reviews.length})`} description="Yorumları yalnızca siparişi teslim edilen müşteriler yazabilir. Uygunsuz bir yorumu gizleyebilirsiniz; yorumlar düzenlenemez.">
        {reviews.length === 0 ? (
          <p className="text-sm text-ink-600">Henüz yorum yok.</p>
        ) : (
          <ul className="divide-y divide-line">
            {reviews.map((r) => (
              <li key={r.id} className="flex flex-wrap items-start justify-between gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    <a href={`/urun/${r.slug}`} target="_blank" rel="noreferrer" className="underline-offset-4 hover:underline">
                      {r.product}
                    </a>{" "}
                    <span className="text-[#c58a00]">{"★".repeat(r.rating)}{"☆".repeat(5 - r.rating)}</span>
                  </p>
                  <p className="text-sm text-ink-600">
                    {r.author} · KK-{String(r.orderSeq).padStart(5, "0")} · {fmt(r.createdAt)}
                  </p>
                  {r.text && <p className="mt-1 text-sm">{r.text}</p>}
                </div>
                <div className="flex items-center gap-2">
                  <Badge tone={r.isPublished ? "ok" : "neutral"}>{r.isPublished ? "Yayında" : "Gizli"}</Badge>
                  <button type="button" disabled={pending} className={btn.secondary} onClick={() => run(() => setReviewPublishedAction(r.id, !r.isPublished))}>
                    {r.isPublished ? "Gizle" : "Yayınla"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title={`“Gelince haber ver” talepleri (${alerts.length})`} description="Tükenen ürün için iletişim bırakan müşteriler. Ürün geldiğinde onlara yazın veya arayın, sonra “Haber verildi” deyin.">
        {alerts.length === 0 ? (
          <p className="text-sm text-ink-600">Bekleyen talep yok.</p>
        ) : (
          <ul className="divide-y divide-line">
            {alerts.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-semibold">
                    {a.product}
                    {a.variant && ` · ${a.variant}`} {a.productStatus === "UNAVAILABLE" ? <Badge tone="warn">Hâlâ tükendi</Badge> : <Badge tone="ok">Satışta</Badge>}
                  </p>
                  <p className="text-sm text-ink-600">
                    {a.contact.includes("@") ? (
                      <a href={`mailto:${a.contact}`} className="underline">
                        {a.contact}
                      </a>
                    ) : (
                      <a href={`tel:${a.contact}`} className="underline">
                        {a.contact}
                      </a>
                    )}{" "}
                    · {fmt(a.createdAt)}
                  </p>
                </div>
                <button type="button" disabled={pending} className={btn.secondary} onClick={() => run(() => markStockAlertNotifiedAction(a.id))}>
                  Haber verildi
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
