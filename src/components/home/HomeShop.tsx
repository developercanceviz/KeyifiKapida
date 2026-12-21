"use client";

import Image from "next/image";
import { createContext, useContext, useMemo, useState } from "react";
import { ProductGrid } from "@/components/product/ProductCard";
import { cn } from "@/lib/utils";
import { gramsOf } from "@/lib/catalog/unit-price";
import type { Product } from "@/lib/catalog/types";
import type { Mood } from "@/lib/settings";

interface Filter {
  mood: number;
  setMood: (i: number) => void;
  cat: string;
  setCat: (c: string) => void;
}
const Ctx = createContext<Filter | null>(null);
const useFilter = () => useContext(Ctx)!;

const jump = () => {
  const el = document.getElementById("tum");
  el?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
};

/** Shares the mood / category choice between "Bugün neyin keyfi?" and "Tüm ürünler". */
export function HomeShop({ children }: { children: React.ReactNode }) {
  const [mood, setMood] = useState(-1);
  const [cat, setCat] = useState("");
  return <Ctx.Provider value={{ mood, setMood, cat, setCat }}>{children}</Ctx.Provider>;
}

export function MoodPicker({ moods }: { moods: Mood[] }) {
  const f = useFilter();
  if (!moods.length) return null;
  return (
    <section aria-labelledby="mood-title" className="container-site pt-2">
      <h2 id="mood-title" className="mb-4 font-display text-[28px] text-forest-900 md:text-[38px]">
        Bugün neyin keyfi?
      </h2>
      <div className="flex snap-x snap-mandatory gap-3 overflow-x-auto pb-1.5">
        {moods.map((m, i) => (
          <button
            key={m.title}
            type="button"
            aria-pressed={f.mood === i}
            onClick={() => {
              const on = f.mood === i ? -1 : i;
              f.setMood(on);
              f.setCat("");
              if (on >= 0) jump();
            }}
            className="flex w-[118px] flex-none snap-start flex-col items-center gap-1.5 p-1 text-center text-sm font-bold text-ink-900"
          >
            <span className={cn("relative h-[92px] w-[92px] overflow-hidden rounded-full border-[3px] border-gold-400", f.mood === i && "border-forest-900 shadow-[0_0_0_3px_#d8ae4a]")}>
              {m.image && <Image src={m.image} alt="" fill sizes="92px" className="object-cover" />}
            </span>
            {m.title}
          </button>
        ))}
      </div>
    </section>
  );
}

const SORTS = [
  { v: "o", label: "Önerilen" },
  { v: "pa", label: "Fiyat: düşükten yükseğe" },
  { v: "pd", label: "Fiyat: yüksekten düşüğe" },
  { v: "r", label: "En yüksek puan" },
  { v: "az", label: "Ada göre (A–Z)" },
  { v: "za", label: "Ada göre (Z–A)" },
];
const low = (p: Product) => Math.min(...p.variants.map((v) => v.priceTry ?? Infinity));

export function AllProducts({ products, categories, moods }: { products: Product[]; categories: { slug: string; name: string }[]; moods: Mood[] }) {
  const f = useFilter();
  const [gram, setGram] = useState("");
  const [sort, setSort] = useState("o");
  const grams = useMemo(
    () => Array.from(new Set(products.flatMap((p) => p.variants.map((v) => gramsOf(v.label)).filter((g): g is number => g != null)))).sort((a, b) => a - b),
    [products],
  );
  const mood = f.mood >= 0 ? moods[f.mood] : null;
  let list = products.filter((p) => (!mood || mood.products.includes(p.slug)) && (!f.cat || p.category === f.cat) && (!gram || p.variants.some((v) => gramsOf(v.label) === Number(gram))));
  const cmp: Record<string, (a: Product, b: Product) => number> = {
    pa: (a, b) => low(a) - low(b),
    pd: (a, b) => low(b) - low(a),
    r: (a, b) => (b.rating?.avg ?? 0) - (a.rating?.avg ?? 0),
    az: (a, b) => a.name.localeCompare(b.name, "tr"),
    za: (a, b) => b.name.localeCompare(a.name, "tr"),
  };
  if (cmp[sort]) list = [...list].sort(cmp[sort]);
  const title = mood ? `${mood.title} için seçtiklerimiz` : f.cat ? categories.find((c) => c.slug === f.cat)?.name : "Tüm ürünler";
  const sel = "h-[46px] rounded-[10px] border border-[#e6dcc4] bg-white px-2.5 text-base";
  return (
    <section aria-labelledby="tum-title" id="tum" className="container-site scroll-mt-40 py-7 md:py-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
        <h2 id="tum-title" className="font-display text-[28px] text-forest-900 md:text-[38px]">
          {title}
        </h2>
        <p className="text-ink-600">{list.length} ürün</p>
      </div>
      <div className="mb-[18px] flex flex-wrap items-center gap-2.5">
        <div className="flex flex-wrap gap-2.5">
          {[{ slug: "", name: "Tümü" }, ...categories].map((c) => (
            <button
              key={c.slug}
              type="button"
              aria-pressed={f.cat === c.slug && f.mood < 0}
              onClick={() => {
                f.setCat(c.slug);
                f.setMood(-1);
              }}
              className={cn("min-h-[44px] rounded-full border px-4 text-[15px] font-semibold", f.cat === c.slug && f.mood < 0 ? "border-forest-950 bg-forest-950 text-white" : "border-[#e6dcc4] bg-white")}
            >
              {c.name}
            </button>
          ))}
        </div>
        <select aria-label="Gramaj" value={gram} onChange={(e) => setGram(e.target.value)} className={sel}>
          <option value="">Tüm gramajlar</option>
          {grams.map((g) => (
            <option key={g} value={g}>
              {g >= 1000 ? `${g / 1000} kg` : `${g} g`}
            </option>
          ))}
        </select>
        <select aria-label="Sırala" value={sort} onChange={(e) => setSort(e.target.value)} className={sel}>
          {SORTS.map((s) => (
            <option key={s.v} value={s.v}>
              {s.label}
            </option>
          ))}
        </select>
      </div>
      {list.length ? <ProductGrid products={list} /> : <p>Bu seçime uyan ürün yok. WhatsApp’tan sorabilirsiniz.</p>}
    </section>
  );
}

