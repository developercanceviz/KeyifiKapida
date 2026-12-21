import type { SeedCategory as Category } from "./types";

// Category images: /public/images/categories/*.webp (converted from /images PNGs).
// Six provisional categories (design system §2). "Kuru Meyve" and gift sets are
// intentionally absent until the owner confirms inventory.
export const categories: Category[] = [
  { slug: "kuruyemis", name: "Kuruyemiş", icon: "nut", intro: "Sohbetlere ve keyifli molalara eşlik eden çeşitler.", image: { src: "/images/categories/kuruyemis.webp", alt: "Seramik kâsede karışık kuruyemiş" } },
  { slug: "kahve", name: "Kahve", icon: "coffee", intro: "Fincanda paylaşılan anlar için kahve çeşitleri.", image: { src: "/images/categories/kahve.webp", alt: "Sabah ışığında fincanda Türk kahvesi" } },
  { slug: "lokum", name: "Lokum", icon: "dessert", intro: "İkramlık ve hediyelik lokum seçenekleri.", image: { src: "/images/categories/lokum.webp", alt: "Gül yapraklarıyla fıstıklı lokum" } },
  { slug: "baharat", name: "Baharat", icon: "leaf", intro: "Mutfağınıza renk ve aroma katan baharatlar.", image: { src: "/images/categories/baharat.webp", alt: "Kâselerde renkli baharatlar" } },
  { slug: "cikolata", name: "Çikolata", icon: "cookie", intro: "Çikolata ve draje çeşitleri.", image: { src: "/images/categories/cikolata.webp", alt: "Çikolata kareleri ve kuruyemiş drajeler" } },
  { slug: "sekerleme", name: "Şekerleme", icon: "candy", intro: "Geleneksel şekerleme çeşitleri.", image: { src: "/images/categories/sekerleme.webp", alt: "Akide şekerleri ve badem şekerleri" } },
];
