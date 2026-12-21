"use client";

import { useState, useTransition } from "react";
import { stockAlertAction } from "@/app/shop-actions";
import { useToast } from "@/components/shop/ToastProvider";
import { cn } from "@/lib/utils";

/** "Gelince haber ver": leaves an e-mail or phone number for a sold-out product. */
export function NotifyButton({ slug, variant, className, big = false }: { slug: string; variant?: string; className?: string; big?: boolean }) {
  const [open, setOpen] = useState(false);
  const [contact, setContact] = useState("");
  const [err, setErr] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const toast = useToast();
  if (!open)
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(big ? "btn-gold w-full min-h-[50px] font-extrabold" : "relative z-10 min-h-[40px] rounded-[9px] border border-line bg-white px-2.5 text-sm font-bold", className)}
      >
        Gelince haber ver
      </button>
    );
  return (
    <form
      className={cn("relative z-10 grid w-full gap-1.5", className)}
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const r = await stockAlertAction({ slug, variant, contact });
          if (!r.ok) return setErr(r.error);
          setOpen(false);
          setContact("");
          toast(r.message ?? "Haber vereceğiz.");
        });
      }}
    >
      <label className="text-[13px] font-semibold">
        E-posta veya cep telefonu
        <input value={contact} onChange={(e) => setContact(e.target.value)} required autoFocus className="mt-1 block h-11 w-full rounded-[10px] border border-[#cfc6b0] bg-white px-2.5 text-base font-normal" />
      </label>
      {err && (
        <p role="alert" className="text-[13px] text-error">
          {err}
        </p>
      )}
      <button type="submit" disabled={pending} className="min-h-[40px] rounded-[10px] bg-forest-900 px-3 text-sm font-bold text-white">
        {pending ? "Kaydediliyor…" : "Haber ver"}
      </button>
    </form>
  );
}
