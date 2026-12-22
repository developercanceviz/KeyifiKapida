"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Bell, BellOff, BellRing, X } from "lucide-react";
import { cn } from "@/lib/utils";

type NewOrder = { id: string; seq: number; number: string; customer: string; total: number; slot: string };

const ON_KEY = "kk_admin_order_alert";
const SEEN_KEY = "kk_admin_last_order_seq";
const POLL_MS = 20_000;
const tl = (n: number) => n.toLocaleString("tr-TR", { style: "currency", currency: "TRY" });

/** Two-note chime made with Web Audio (no sound file needed). */
function chime(ctx: AudioContext | null) {
  if (!ctx) return;
  const t0 = ctx.currentTime;
  [880, 1318.5].forEach((f, i) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t0 + i * 0.22);
    g.gain.exponentialRampToValueAtTime(0.35, t0 + i * 0.22 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.22 + 0.6);
    o.connect(g).connect(ctx.destination);
    o.start(t0 + i * 0.22);
    o.stop(t0 + i * 0.22 + 0.65);
  });
}

/**
 * New-order alert for the admin panel: polls every 20 s; on a new order it plays a chime,
 * shows a banner (and a browser notification when allowed) and keeps the pending badge live.
 */
export function useOrderAlert(initialPending: number) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, setPending] = useState(initialPending);
  const [enabled, setEnabled] = useState(false);
  const [fresh, setFresh] = useState<NewOrder[]>([]);
  const audio = useRef<AudioContext | null>(null);
  const enabledRef = useRef(false);
  enabledRef.current = enabled;

  useEffect(() => setPending(initialPending), [initialPending]);
  useEffect(() => setEnabled(localStorage.getItem(ON_KEY) !== "0"), []);

  // Browsers allow sound only after a click: unlock the audio on the first interaction.
  useEffect(() => {
    const unlock = () => {
      if (!audio.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) audio.current = new AC();
      }
      void audio.current?.resume();
    };
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
    };
  }, []);

  const poll = useCallback(async () => {
    const seen = localStorage.getItem(SEEN_KEY);
    const r = await fetch(`/api/admin/order-alerts${seen ? `?after=${seen}` : ""}`, { cache: "no-store" }).catch(() => null);
    if (!r?.ok) return;
    const d: { pending: number; latestSeq: number; orders: NewOrder[] } = await r.json();
    setPending(d.pending);
    // First run in this browser: remember the newest order without alerting about old ones.
    if (seen === null) {
      localStorage.setItem(SEEN_KEY, String(d.latestSeq));
      return;
    }
    if (!d.orders.length) return;
    localStorage.setItem(SEEN_KEY, String(d.latestSeq));
    setFresh((f) => [...d.orders, ...f].slice(0, 5));
    router.refresh();
    if (!enabledRef.current) return;
    chime(audio.current);
    if ("Notification" in window && Notification.permission === "granted") {
      const o = d.orders[0];
      const n = new Notification(d.orders.length > 1 ? `${d.orders.length} yeni sipariş` : `Yeni sipariş ${o.number}`, {
        body: `${o.customer} · ${tl(o.total)} · ${o.slot}`,
        tag: "kk-new-order",
      });
      n.onclick = () => {
        window.focus();
        router.push(`/admin/siparisler/${o.id}`);
      };
    }
  }, [router]);

  useEffect(() => {
    void poll();
    const t = setInterval(poll, POLL_MS);
    const onVisible = () => document.visibilityState === "visible" && void poll();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(t);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [poll]);

  // Tab title shows the number of unseen new orders (re-applied when Next.js rewrites the title).
  useEffect(() => {
    const apply = () => {
      const base = document.title.replace(/^\(\d+\) /, "");
      const want = fresh.length ? `(${fresh.length}) ${base}` : base;
      if (document.title !== want) document.title = want;
    };
    apply();
    const obs = new MutationObserver(apply);
    obs.observe(document.head, { subtree: true, childList: true, characterData: true });
    return () => obs.disconnect();
  }, [fresh, pathname]);

  const toggle = async () => {
    const next = !enabled;
    setEnabled(next);
    localStorage.setItem(ON_KEY, next ? "1" : "0");
    if (next) {
      if (!audio.current) {
        const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        if (AC) audio.current = new AC();
      }
      await audio.current?.resume();
      chime(audio.current); // so the owner hears what the alert sounds like
      if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
    }
  };

  return { pending, enabled, toggle, fresh, dismiss: (id?: string) => setFresh((f) => (id ? f.filter((o) => o.id !== id) : [])) };
}

export function OrderAlertToggle({ enabled, onToggle, dark }: { enabled: boolean; onToggle: () => void; dark?: boolean }) {
  const [perm, setPerm] = useState<string>("default");
  useEffect(() => setPerm("Notification" in window ? Notification.permission : "unsupported"), [enabled]);
  const Icon = enabled ? Bell : BellOff;
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={enabled}
      title={enabled && perm === "denied" ? "Tarayıcı bildirimleri engelli; yalnızca ses ve uyarı kutusu çalışır." : undefined}
      className={cn(
        "flex min-h-[40px] w-full items-center gap-3 rounded-lg px-3 text-sm",
        dark ? "text-cream-100/85 hover:bg-forest-800" : "text-forest-900 hover:bg-cream-100",
      )}
    >
      <Icon className={cn("h-[18px] w-[18px]", enabled && (dark ? "text-gold-400" : "text-gold-600"))} aria-hidden />
      <span className="flex-1 text-left">Yeni sipariş uyarısı</span>
      <span className={cn("rounded-full px-2 py-0.5 text-xs font-bold", enabled ? "bg-success text-white" : dark ? "bg-forest-800 text-cream-100/70" : "bg-cream-100 text-ink-600")}>
        {enabled ? "Açık" : "Kapalı"}
      </span>
    </button>
  );
}

export function NewOrderBanner({ orders, onDismiss }: { orders: NewOrder[]; onDismiss: (id?: string) => void }) {
  if (!orders.length) return null;
  return (
    <div role="alert" className="fixed bottom-4 right-4 z-[70] w-[min(calc(100%-32px),380px)] space-y-2 print:hidden">
      {orders.slice(0, 3).map((o) => (
        <div key={o.id} className="flex items-start gap-3 rounded-card border-2 border-gold-400 bg-white p-4 shadow-card">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gold-400 text-forest-950">
            <BellRing className="h-5 w-5" aria-hidden />
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-bold text-forest-900">Yeni sipariş {o.number}</p>
            <p className="truncate text-sm text-ink-600">
              {o.customer} · {tl(o.total)}
            </p>
            <p className="text-xs text-ink-600">Teslimat: {o.slot}</p>
            <Link href={`/admin/siparisler/${o.id}`} onClick={() => onDismiss(o.id)} className="mt-2 inline-flex min-h-[36px] items-center rounded-lg bg-forest-900 px-3 text-sm font-semibold text-white hover:bg-forest-800">
              Siparişi aç
            </Link>
          </div>
          <button type="button" onClick={() => onDismiss(o.id)} aria-label="Uyarıyı kapat" className="-m-1 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-ink-600 hover:bg-cream-100">
            <X className="h-4 w-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}
