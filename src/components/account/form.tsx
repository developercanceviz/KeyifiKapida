"use client";

import Image from "next/image";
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
    <button type="submit" disabled={pending} className={cn("btn-gold w-full min-h-[50px] text-[16px]", className)}>
      {pending ? pendingText : children}
    </button>
  );
}

/** Centered card used by login / register / password pages. */
export function AuthCard({ title, lead, children }: { title: string; lead?: string; children: React.ReactNode }) {
  return (
    <div className="container-site flex justify-center py-6 lg:py-14">
      <div className="w-full max-w-md">
        <Image src="/brand/logo-rozet-512.png" alt="" width={64} height={64} className="h-16 w-16 rounded-full" />
        <h1 className="mt-4 font-display text-[28px] font-extrabold leading-tight text-ink-900">{title}</h1>
        {lead && <p className="mt-1.5 text-[15px] text-ink-600">{lead}</p>}
        <div className="mt-5 rounded-xl border border-line bg-white p-5 sm:p-6 [&>form]:mt-0">{children}</div>
      </div>
    </div>
  );
}
