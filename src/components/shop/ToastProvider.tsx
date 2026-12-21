"use client";

import { createContext, useCallback, useContext, useRef, useState } from "react";

const Ctx = createContext<(text: string) => void>(() => {});

/** Short status messages ("Sepete eklendi", "Favorilere eklendi"), as in the theme. */
export const useToast = () => useContext(Ctx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [text, setText] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const show = useCallback((t: string) => {
    setText(t);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setText(null), 2600);
  }, []);
  return (
    <Ctx.Provider value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className={`pointer-events-none fixed bottom-[150px] left-1/2 z-[60] max-w-[calc(100%-32px)] -translate-x-1/2 rounded-xl bg-forest-950 px-4 py-3 text-[15px] text-white shadow-card transition-opacity md:bottom-24 ${text ? "opacity-100" : "opacity-0"}`}
      >
        {text}
      </div>
    </Ctx.Provider>
  );
}
