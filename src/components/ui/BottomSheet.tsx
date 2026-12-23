"use client";

import { X } from "lucide-react";
import { useDialog } from "./useDialog";

/** Small sheet that slides up from the bottom on phones and sits centred on larger screens. */
export function BottomSheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode }) {
  const ref = useDialog(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <div className="absolute inset-0 bg-forest-950/60" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        tabIndex={-1}
        className="relative w-full max-w-md animate-[sheet-up_220ms_cubic-bezier(0.2,0,0,1)] rounded-t-2xl bg-cream-50 p-4 pb-[calc(16px+env(safe-area-inset-bottom))] text-ink-900 shadow-card outline-none sm:rounded-2xl sm:pb-4"
      >
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="font-display text-[18px] font-bold leading-tight text-ink-900">{title}</h2>
          <button type="button" onClick={onClose} aria-label="Kapat" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-white text-forest-900 hover:bg-cream-100">
            <X aria-hidden="true" className="h-5 w-5" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
