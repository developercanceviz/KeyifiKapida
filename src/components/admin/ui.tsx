"use client";

import { createContext, useCallback, useContext, useId, useState } from "react";
import { CheckCircle2, AlertTriangle, X } from "lucide-react";
import { cn } from "@/lib/utils";

// ─── Toasts ─────────────────────────────────────────────────────────

type Toast = { id: number; tone: "ok" | "error"; text: string };
const ToastCtx = createContext<(tone: Toast["tone"], text: string) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((tone: Toast["tone"], text: string) => {
    const id = Date.now() + Math.random();
    setItems((l) => [...l, { id, tone, text }]);
    setTimeout(() => setItems((l) => l.filter((t) => t.id !== id)), tone === "error" ? 7000 : 3500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed bottom-20 right-4 z-[60] flex w-[min(92vw,380px)] flex-col gap-2" role="status" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={cn(
              "pointer-events-auto flex items-start gap-2 rounded-xl border px-4 py-3 text-sm shadow-card",
              t.tone === "ok" ? "border-success/30 bg-white text-success" : "border-error/30 bg-white text-error",
            )}
          >
            {t.tone === "ok" ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />}
            <span className="flex-1 text-ink-900">{t.text}</span>
            <button type="button" onClick={() => setItems((l) => l.filter((x) => x.id !== t.id))} aria-label="Kapat" className="text-ink-600">
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}

// ─── Layout pieces ──────────────────────────────────────────────────

export function PageTitle({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="font-display text-[28px] font-semibold leading-tight text-forest-900">{title}</h1>
        {description && <p className="mt-1 max-w-2xl text-sm text-ink-600">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

export function Card({ title, description, children, className, actions }: { title?: string; description?: string; children: React.ReactNode; className?: string; actions?: React.ReactNode }) {
  return (
    <section className={cn("rounded-panel border border-line bg-white p-5 md:p-6", className)}>
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            {title && <h2 className="text-[17px] font-bold text-forest-900">{title}</h2>}
            {description && <p className="mt-0.5 text-sm text-ink-600">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}

// ─── Form controls ──────────────────────────────────────────────────

const inputCls =
  "w-full rounded-lg border border-line bg-white px-3 py-2.5 text-[15px] text-ink-900 placeholder:text-ink-600/60 focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/20 disabled:bg-cream-100";

export function Field({ label, hint, error, children, className }: { label: string; hint?: string; error?: string; children: (id: string) => React.ReactNode; className?: string }) {
  const id = useId();
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-ink-900">
        {label}
      </label>
      {children(id)}
      {hint && !error && <p className="text-xs text-ink-600">{hint}</p>}
      {error && <p className="text-xs font-medium text-error">{error}</p>}
    </div>
  );
}

export function TextInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={cn(inputCls, props.className)} />;
}

export function TextArea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={cn(inputCls, "resize-y", props.className)} />;
}

export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={cn(inputCls, "pr-8", props.className)} />;
}

export function Toggle({ checked, onChange, label, hint, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; disabled?: boolean }) {
  return (
    <label className={cn("flex cursor-pointer items-start gap-3", disabled && "cursor-not-allowed opacity-60")}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn("relative mt-0.5 h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-forest-800" : "bg-line")}
      >
        <span className={cn("absolute left-0 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", checked ? "translate-x-[22px]" : "translate-x-0.5")} />
      </button>
      <span>
        <span className="block text-sm font-semibold text-ink-900">{label}</span>
        {hint && <span className="block text-xs text-ink-600">{hint}</span>}
      </span>
    </label>
  );
}

export function Badge({ tone = "neutral", children }: { tone?: "neutral" | "ok" | "warn" | "error" | "gold"; children: React.ReactNode }) {
  const tones = {
    neutral: "bg-cream-100 text-ink-600",
    ok: "bg-success/10 text-success",
    warn: "bg-gold-200/60 text-forest-900",
    error: "bg-error/10 text-error",
    gold: "bg-gold-400/20 text-gold-600",
  };
  return <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone])}>{children}</span>;
}

export const btn = {
  primary: "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg bg-forest-900 px-4 text-sm font-semibold text-cream-50 hover:bg-forest-800 disabled:opacity-50",
  secondary: "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-line bg-white px-4 text-sm font-semibold text-forest-900 hover:bg-cream-100 disabled:opacity-50",
  danger: "inline-flex min-h-[40px] items-center justify-center gap-2 rounded-lg border border-error/30 bg-white px-4 text-sm font-semibold text-error hover:bg-error/5 disabled:opacity-50",
  ghost: "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg px-2.5 text-sm font-semibold text-forest-900 hover:bg-cream-100 disabled:opacity-50",
};

/** Confirm a destructive action with a native dialog (accessible, no extra deps). */
export function confirmDanger(text: string): boolean {
  return typeof window !== "undefined" && window.confirm(text);
}
