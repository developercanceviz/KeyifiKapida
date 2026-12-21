"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { cancelOrderAction } from "@/app/shop-actions";
import { FormError } from "./form";

export function CancelOrderButton({ seq }: { seq: number }) {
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
            const r = await cancelOrderAction(seq);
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
