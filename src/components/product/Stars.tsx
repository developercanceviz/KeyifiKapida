import { cn } from "@/lib/utils";

/** "★★★★☆ 4,5 (12)" — or "Henüz yorum yok". */
export function Stars({ rating, className, size = "sm" }: { rating?: { avg: number; count: number }; className?: string; size?: "sm" | "lg" }) {
  if (!rating || !rating.count) return <div className={cn("flex min-h-[22px] items-center text-[13px] text-ink-600", className)}>Henüz yorum yok</div>;
  const n = Math.round(rating.avg);
  return (
    <div className={cn("flex min-h-[22px] items-center gap-1.5 text-[13px] text-ink-600", className)}>
      <span aria-label={`5 üzerinden ${rating.avg.toLocaleString("tr-TR")}`} className={cn("tracking-[1px] text-[#c58a00]", size === "lg" ? "text-xl" : "text-[15px]")}>
        {"★★★★★".slice(0, n)}
        {"☆☆☆☆☆".slice(0, 5 - n)}
      </span>
      {rating.avg.toLocaleString("tr-TR", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} ({rating.count})
    </div>
  );
}
