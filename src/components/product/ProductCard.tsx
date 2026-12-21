import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { ImageSlot } from "@/components/ui/ImageSlot";
import { SampleBadge, categoryIcons } from "@/components/ui/primitives";
import { formatTry } from "@/lib/catalog/query";
import type { Product } from "@/lib/catalog/types";
import { cn } from "@/lib/utils";
import { FavoriteButton } from "@/components/favorites/FavoriteButton";

export function availabilityLabel(p: Product): string {
  if (p.status === "unavailable") return "Şu anda mevcut değil";
  const prices = p.variants.map((v) => v.priceTry).filter((n): n is number => typeof n === "number");
  if (prices.length === p.variants.length && prices.length > 0) return `${formatTry(Math.min(...prices))}’den başlayan`;
  return "Fiyat için iletişime geçin";
}

/** Whole card is a single link (keyboard focus ring on the card). */
export function ProductCard({ product, headingLevel = "h3" }: { product: Product; headingLevel?: "h2" | "h3" }) {
  const Heading = headingLevel;
  const weights = product.variants.map((v) => v.label).join(" / ");
  const unavailable = product.status === "unavailable";
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-card border border-line bg-white transition-[box-shadow,transform] hover:-translate-y-1 hover:shadow-card focus-within:shadow-card motion-reduce:hover:translate-y-0">
      <ImageSlot
        image={product.images[0]}
        icon={categoryIcons[product.categoryIcon]}
        className={cn("aspect-[4/5] w-full", unavailable && "opacity-60")}
      />
      <FavoriteButton slug={product.slug} name={product.name} />
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p className="flex flex-wrap items-center gap-2 text-xs font-medium text-gold-600">
          {product.categoryName}
          {product.isSample && <SampleBadge />}
        </p>
        <Heading className="text-[16px] font-semibold leading-snug text-forest-900">
          <Link href={`/urun/${product.slug}`} className="after:absolute after:inset-0 after:rounded-card focus:outline-none focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-forest-900">
            {product.name}
          </Link>
        </Heading>
        {weights && <p className="text-sm text-ink-600">{weights}</p>}
        <p className={cn("mt-auto pt-2 text-sm font-medium", unavailable ? "text-error" : "text-ink-900")}>{availabilityLabel(product)}</p>
        <span aria-hidden="true" className="mt-1 inline-flex items-center gap-1 text-sm font-semibold text-forest-900">
          İncele <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </article>
  );
}

export function ProductGrid({ products, className }: { products: Product[]; className?: string }) {
  return (
    <ul className={cn("grid grid-cols-2 gap-4 md:gap-5 lg:grid-cols-3 xl:grid-cols-4 xl:gap-6", className)}>
      {products.map((p) => (
        <li key={p.slug}>
          <ProductCard product={p} />
        </li>
      ))}
    </ul>
  );
}
