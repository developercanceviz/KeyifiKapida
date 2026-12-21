"use client";

import { useId } from "react";
import { useFormStatus } from "react-dom";
import { cn } from "@/lib/utils";

export const inputCls =
  "w-full rounded-lg border border-line bg-white px-3.5 py-3 text-[16px] text-ink-900 placeholder:text-ink-600/60 focus:border-forest-800 focus:outline-none focus:ring-2 focus:ring-forest-800/20 disabled:bg-cream-100";

export function FormField({
  label,
  hint,
  className,
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: (id: string, describedBy?: string) => React.ReactNode;
}) {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-semibold text-ink-900">
        {label}
      </label>
      {children(id, hintId)}
      {hint && (
        <p id={hintId} className="text-xs text-ink-600">
          {hint}
        </p>
      )}
    </div>
  );
}

export function FormError({ children }: { children?: React.ReactNode }) {
  if (!children) return null;
  return (
    <p role="alert" className="rounded-lg bg-error/10 px-3 py-2.5 text-sm font-medium text-error">
      {children}
    </p>
  );
}

export function FormNotice({ children }: { children: React.ReactNode }) {
  return <p className="rounded-lg border border-success/30 bg-success/5 px-3 py-2.5 text-sm font-medium text-success">{children}</p>;
}

/** Submit button for <form action={serverAction}> forms. */
export function SubmitButton({ children, pendingText, className }: { children: React.ReactNode; pendingText: string; className?: string }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={cn("btn-primary w-full min-h-[48px] text-[16px]", className)}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Centered card used by login / register / password pages. */
export function AuthCard({ title, lead, children, tabs }: { title: string; lead?: string; children: React.ReactNode; tabs?: { active: "giris" | "kayit"; next: string } }) {
  const q = tabs && tabs.next !== "/hesabim" ? `?next=${encodeURIComponent(tabs.next)}` : "";
  return (
    <div className="paper border-b border-line">
      <div className="container-site flex justify-center py-12 lg:py-16">
        <div className="w-full max-w-md rounded-panel border border-line bg-white p-6 shadow-sm sm:p-8">
          {tabs && (
            <nav aria-label="Giriş veya üyelik" className="mb-5 grid grid-cols-2 gap-1 rounded-xl bg-cream-100 p-1">
              {(
                [
                  ["giris", "/giris", "Giriş yap"],
                  ["kayit", "/kayit", "Üye ol"],
                ] as const
              ).map(([k, href, label]) => (
                <a
                  key={k}
                  href={href + q}
                  aria-current={tabs.active === k ? "page" : undefined}
                  className={`flex min-h-[44px] items-center justify-center rounded-lg font-bold ${tabs.active === k ? "bg-forest-950 text-white" : "text-forest-900"}`}
                >
                  {label}
                </a>
              ))}
            </nav>
          )}
          <h1 className="font-display text-[30px] font-medium text-forest-900">{title}</h1>
          {lead && <p className="mt-2 text-ink-600">{lead}</p>}
          {children}
        </div>
      </div>
    </div>
  );
}
