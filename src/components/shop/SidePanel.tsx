"use client";

import { X } from "lucide-react";
import { useDialog } from "@/components/ui/useDialog";
import { cn } from "@/lib/utils";

/** Right-hand sheet (full screen on phones) used for the cart and the address picker. */
export function SidePanel({
  open,
  onClose,
  label,
  children,
  back,
  className,
}: {
  open: boolean;
  onClose: () => void;
  label: string;
  children: React.ReactNode;
  /** Optional "←" button in place of the close button */
  back?: { label: string; onClick: () => void };
  className?: string;
}) {
  const ref = useDialog(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-forest-950/60" onClick={onClose} aria-hidden="true" />
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        className={cn("relative flex h-full w-full flex-col overflow-y-auto bg-cream-50 p-5 shadow-card outline-none sm:w-[460px]", className)}
      >
        <button
          type="button"
          onClick={back ? back.onClick : onClose}
          aria-label={back ? back.label : "Kapat"}
          className="absolute right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-line bg-white text-xl text-forest-900 hover:bg-cream-100"
        >
          {back ? "←" : <X aria-hidden="true" className="h-5 w-5" />}
        </button>
        {children}
      </div>
    </div>
  );
}
