import Link from "next/link";
import { ChevronRight, Coffee, Cookie, Candy, Dessert, Leaf, Nut, type LucideIcon } from "lucide-react";
import type { CategoryIcon } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { showSampleBadges } from "@/lib/site";

export const categoryIcons: Record<CategoryIcon, LucideIcon> = {
  nut: Nut,
  coffee: Coffee,
  dessert: Dessert,
  leaf: Leaf,
  cookie: Cookie,
  candy: Candy,
};

/** Fine gold rules with a small leaf sprig (as in the reference concept) — decorative only. */
export function Ornament({ className, tone = "gold", wide = false }: { className?: string; tone?: "gold" | "light"; wide?: boolean }) {
  const line = tone === "gold" ? "bg-gold-600/60" : "bg-gold-400/80";
  const fill = tone === "gold" ? "#9A5B1E" : "#E2A33A";
  const width = wide ? "w-20 sm:w-32" : "w-12 sm:w-20";
  return (
    <span aria-hidden="true" className={cn("flex items-center gap-2", className)}>
      <span className={cn("h-px", width, line)} />
      <svg viewBox="0 0 24 16" className={wide ? "h-5 w-8" : "h-4 w-6"} fill={fill}>
        <path d="M12 1.2c2.3 2.7 2.3 6.5 0 10-2.3-3.5-2.3-7.3 0-10z" />
        <path d="M11 12.6C8.4 12.3 5.4 10.3 4.2 7c3.3.1 6 2.5 6.8 5.6z" />
        <path d="M13 12.6c2.6-.3 5.6-2.3 6.8-5.6-3.3.1-6 2.5-6.8 5.6z" />
        <rect x="11.4" y="12.4" width="1.2" height="2.6" rx=".6" />
      </svg>
      <span className={cn("h-px", width, line)} />
    </span>
  );
}

export function SectionHeading({
  title,
  lead,
  as: Tag = "h2",
  align = "center",
  id,
}: {
  title: string;
  lead?: string;
  as?: "h1" | "h2";
  align?: "center" | "left";
  id?: string;
}) {
  return (
    <div className={cn("mb-5 lg:mb-8", align === "center" ? "text-center" : "text-left")}>
      <Tag id={id} className="font-display text-[24px] font-extrabold tracking-[-0.01em] text-ink-900 lg:text-[30px]">
        {title}
      </Tag>
      {lead && <p className={cn("mt-2 text-[15px] text-ink-600", align === "center" && "mx-auto max-w-prose")}>{lead}</p>}
    </div>
  );
}

export interface Crumb {
  label: string;
  href?: string;
}

export function Breadcrumbs({ items, tone = "light" }: { items: Crumb[]; tone?: "light" | "dark" }) {
  return (
    <nav aria-label="Sayfa konumu" className="mb-4">
      <ol className={cn("flex flex-wrap items-center gap-1 text-sm", tone === "dark" ? "text-cream-100/80" : "text-ink-600")}>
        {items.map((c, i) => (
          <li key={i} className="flex min-w-0 items-center gap-1">
            {i > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 opacity-60" />}
            {c.href ? (
              <Link href={c.href} className="inline-flex min-h-[32px] items-center rounded underline-offset-4 hover:underline">
                {c.label}
              </Link>
            ) : (
              <span aria-current="page" className={cn("truncate font-semibold", tone === "dark" ? "text-white" : "text-ink-900")}>
                {c.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** Marks demo data; rendered only in development / review builds. */
export function SampleBadge({ className }: { className?: string }) {
  if (!showSampleBadges()) return null;
  return (
    <span className={cn("inline-block rounded-full border border-dashed border-gold-600 bg-gold-200/60 px-2 py-0.5 text-[11px] font-semibold text-forest-950", className)}>
      Örnek veri
    </span>
  );
}

export function PageHeader({
  title,
  lead,
  crumbs,
}: {
  title: string;
  lead?: string;
  crumbs: Crumb[];
}) {
  return (
    <section className="paper">
      <div className="container-site pb-1 pt-4 lg:pb-2 lg:pt-8">
        <div className="hidden md:block">
          <Breadcrumbs items={crumbs} />
        </div>
        <h1 className="font-display text-[26px] font-extrabold leading-tight tracking-[-0.01em] text-ink-900 lg:text-[36px]">{title}</h1>
        {lead && <p className="mt-1.5 max-w-prose text-[15px] text-ink-600">{lead}</p>}
      </div>
    </section>
  );
}
