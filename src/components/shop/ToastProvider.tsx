"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

type ToastAction = { label: string; onClick: () => void };
type Toast = { text: string; action?: ToastAction };

const Ctx = createContext<(text: string, action?: ToastAction) => void>(() => {});

/** Short status messages ("Sepete eklendi", "Favorilere eklendi"), optionally with one action button. */
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const show = useCallback((text: string, action?: ToastAction) => {
    setToast({ text, action });
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setToast(null), action ? 4000 : 2600);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`fixed bottom-[92px] left-1/2 z-[60] flex w-max max-w-[calc(100%-32px)] -translate-x-1/2 items-center gap-3 rounded-lg bg-forest-950 py-2 pl-4 pr-2 text-[15px] text-white shadow-card transition-opacity md:bottom-8 ${toast ? "opacity-100" : "pointer-events-none opacity-0"} ${toast?.action ? "" : "pr-4"}`}
      >
        <span className="py-1">{toast?.text}</span>
        {toast?.action && (
          <button
            type="button"
            onClick={() => {
              setToast(null);
              toast.action!.onClick();
            }}
            className="min-h-[40px] shrink-0 rounded-md bg-gold-400 px-3 text-sm font-bold text-forest-950 hover:bg-gold-200"
          >
            {toast.action.label}
          </button>
        )}
      </div>
    </Ctx.Provider>
  );
}
