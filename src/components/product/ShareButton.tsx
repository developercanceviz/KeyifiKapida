"use client";

import { useEffect, useRef, useState } from "react";
import { Copy, Share2 } from "lucide-react";
import { WhatsAppIcon } from "@/components/ui/WhatsAppIcon";
import { useToast } from "@/components/shop/ToastProvider";
import { cn } from "@/lib/utils";

/**
 * "Paylaş" on the product page. Phones: the system share sheet (WhatsApp,
 * Instagram, Messages…). Elsewhere: a small menu with WhatsApp and copy link.
 */
export function ShareButton({ name, className }: { name: string; className?: string }) {
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const url = () => window.location.href.split("#")[0].split("?")[0];
  const text = `${name} – Keyfi Kapıda`;

  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !box.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [open]);

  const share = async () => {
    if (typeof navigator.share === "function" && window.matchMedia("(pointer: coarse)").matches) {
      try {
        await navigator.share({ title: text, text, url: url() });
      } catch {
        /* closed by the user */
      }
      return;
    }
    setOpen((o) => !o);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url());
      toast("Bağlantı kopyalandı");
    } catch {
      toast("Bağlantı kopyalanamadı");
    }
    setOpen(false);
  };

  return (
    <div ref={box} className={cn("relative", className)}>
      <button
        type="button"
        onClick={share}
        aria-label={`${name} ürününü paylaş`}
        aria-haspopup="menu"
        aria-expanded={open}
        title="Paylaş"
        className="flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-forest-900 hover:bg-cream-100"
      >
        <Share2 aria-hidden="true" className="h-5 w-5" />
      </button>
      {open && (
        <div role="menu" aria-label="Paylaş" className="absolute right-0 top-12 z-20 w-56 rounded-card border border-line bg-white p-1.5 shadow-card">
          <a
            role="menuitem"
            href={`https://wa.me/?text=${encodeURIComponent(`${text}\n${typeof window === "undefined" ? "" : url()}`)}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setOpen(false)}
            className="flex min-h-[40px] items-center gap-2.5 rounded-md px-3 text-[15px] font-medium text-forest-900 hover:bg-cream-100"
          >
            <WhatsAppIcon className="h-5 w-5" /> WhatsApp’ta paylaş
          </a>
          <button
            type="button"
            role="menuitem"
            onClick={copy}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-md px-3 text-left text-[15px] font-medium text-forest-900 hover:bg-cream-100"
          >
            <Copy aria-hidden="true" className="h-5 w-5" /> Bağlantıyı kopyala
          </button>
        </div>
      )}
    </div>
  );
}
