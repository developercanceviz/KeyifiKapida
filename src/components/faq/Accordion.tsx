"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** WAI-ARIA disclosure accordion: each question is a button controlling its panel. */
export function Accordion({ items, draftNote }: { items: { q: string; a: string; draft?: boolean }[]; draftNote?: string }) {
  const id = useId();
  const [open, setOpen] = useState<number | null>(null);
  return (
    <div className="divide-y divide-line rounded-card border border-line bg-white">
      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q}>
            <h3>
              <button
                type="button"
                id={`${id}-h-${i}`}
                aria-expanded={isOpen}
                aria-controls={`${id}-p-${i}`}
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex min-h-[56px] w-full items-center justify-between gap-4 px-5 py-4 text-left text-[16px] font-semibold text-forest-900 hover:bg-cream-50"
              >
                <span>
                  {item.q}
                  {item.draft && draftNote && (
                    <span className="ml-2 rounded-full border border-dashed border-gold-600 bg-gold-200/60 px-2 py-0.5 text-[11px] font-semibold text-forest-950">
                      {draftNote}
                    </span>
                  )}
                </span>
                <ChevronDown aria-hidden="true" className={cn("h-5 w-5 shrink-0 text-gold-600 transition-transform", isOpen && "rotate-180")} />
              </button>
            </h3>
            <div id={`${id}-p-${i}`} role="region" aria-labelledby={`${id}-h-${i}`} hidden={!isOpen} className="px-5 pb-5 text-ink-600">
              {item.a}
            </div>
          </div>
        );
      })}
    </div>
  );
}
