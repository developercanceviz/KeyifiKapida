import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Shared empty / error / unavailable state block. */
export function StatePanel({
  icon: Icon,
  title,
  text,
  children,
  as: Tag = "h2",
  className,
  role,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  children?: React.ReactNode;
  as?: "h1" | "h2";
  className?: string;
  role?: "status" | "alert";
}) {
  return (
    <div role={role} className={cn("mx-auto flex max-w-xl flex-col items-center px-4 py-14 text-center", className)}>
      <span className="mb-5 flex h-16 w-16 items-center justify-center rounded-full border border-gold-600/40 bg-cream-100 text-forest-900">
        <Icon aria-hidden="true" strokeWidth={1.75} className="h-7 w-7" />
      </span>
      <Tag className="font-display text-2xl font-medium text-forest-900 lg:text-[28px]">{title}</Tag>
      {text && <p className="mt-3 text-ink-600">{text}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
