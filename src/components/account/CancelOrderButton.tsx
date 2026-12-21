"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelOrderAction, cancelGuestOrderAction } from "@/app/shop-actions";
import { FormError } from "./form";

export type CancelTarget = { seq: number } | { token: string };

export function CancelOrderButton({ target }: { target: CancelTarget }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <div>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (!window.confirm("Siparişinizi iptal etmek istediğinize emin misiniz?")) return;
          start(async () => {
            const r = "seq" in target ? await cancelOrderAction(target.seq) : await cancelGuestOrderAction(target.token);
            if (!r.ok) return setError(r.error);
            router.refresh();
          });
        }}
        className="btn min-h-[44px] border border-error/40 px-4 text-error hover:bg-error/5"
      >
        {pending ? "İptal ediliyor…" : "Siparişi İptal Et"}
      </button>
      <div className="mt-2">
        <FormError>{error ?? undefined}</FormError>
      </div>
    </div>
  );
}
