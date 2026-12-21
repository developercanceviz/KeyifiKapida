/**
 * Idempotent seed: loads the sample catalog, FAQ and store defaults, and the
 * first OWNER admin. Safe to re-run — existing rows (by slug/email) are kept,
 * so owner edits made in the admin panel are never overwritten.
 *
 *   npm run db:seed
 */
import "dotenv/config";
import { randomBytes } from "crypto";
import { hash } from "bcryptjs";
import { PrismaClient } from "@prisma/client";
import { categories } from "./seed-data/categories";
import { products } from "./seed-data/products";
import { faqGroups, heroImage, HERO_HEADLINE } from "./seed-data/content";
import { business } from "./seed-data/business";

const prisma = new PrismaClient();
const STATUS = { available: "AVAILABLE", enquiry: "ENQUIRY", unavailable: "UNAVAILABLE" } as const;

async function main() {
  // Store settings (only created if missing).
  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: {
      id: 1,
      whatsappNumber: business.whatsapp.number,
      whatsappDisplay: business.whatsapp.display,
      instagramHandle: business.instagram.handle,
      instagramUrl: business.instagram.url,
      addressNeighbourhood: business.address.neighbourhood,
      addressDistrict: business.address.district,
      addressCity: business.address.city,
      heroHeadline: HERO_HEADLINE,
      heroImageUrl: heroImage?.src ?? null,
      heroImageAlt: heroImage?.alt ?? null,
    },
  });

  const catIds: Record<string, string> = {};
  for (const [i, c] of categories.entries()) {
    const row = await prisma.category.upsert({
      where: { slug: c.slug },
      update: {},
      create: { slug: c.slug, name: c.name, intro: c.intro, icon: c.icon, imageUrl: c.image?.src, imageAlt: c.image?.alt, sortOrder: i },
    });
    catIds[c.slug] = row.id;
  }

  let created = 0;
  for (const [i, p] of products.entries()) {
    const exists = await prisma.product.findUnique({ where: { slug: p.slug }, select: { id: true } });
    if (exists) continue;
    await prisma.product.create({
      data: {
        slug: p.slug,
        name: p.name,
        categoryId: catIds[p.category],
        summary: p.summary,
        kind: p.kind,
        ingredients: p.ingredients,
        allergens: p.allergens,
        storage: p.storage,
        status: STATUS[p.status],
        featured: !!p.featured,
        isSample: p.isSample,
        sortOrder: i,
        variants: { create: p.variants.map((v, j) => ({ label: v.label, available: v.available, priceTry: v.priceTry, sortOrder: j })) },
        images: { create: p.images.map((img, j) => ({ url: img.src, alt: img.alt, sortOrder: j })) },
      },
    });
    created++;
  }

  if ((await prisma.faqItem.count()) === 0) {
    let order = 0;
    for (const g of faqGroups) {
      for (const item of g.items) {
        await prisma.faqItem.create({ data: { groupKey: g.id, question: item.q, answer: item.a, approved: item.approved, sortOrder: order++ } });
      }
    }
  }

  // Seed images into the media library so they can be reused from the admin.
  const urls = [
    ...categories.map((c) => c.image).filter(Boolean),
    ...products.flatMap((p) => p.images),
    heroImage,
    { src: "/images/site/sofra-kahve-fistik-lokum.webp", alt: "Türk kahvesi, güllü lokum ve Antep fıstığı" },
    { src: "/images/site/kahve-kuruyemis-lokum.webp", alt: "Fıstık, badem ve fındık kâseleri; Türk kahvesi ve lokum" },
  ] as { src: string; alt: string }[];
  for (const img of urls) {
    await prisma.media.upsert({ where: { url: img.src }, update: {}, create: { url: img.src, pathname: img.src, alt: img.alt } });
  }

  // First owner account.
  const email = (process.env.ADMIN_EMAIL || "admin@keyfikuruyemis.local").trim().toLowerCase();
  if (!(await prisma.adminUser.findUnique({ where: { email } }))) {
    const password = process.env.ADMIN_PASSWORD?.trim() || randomBytes(12).toString("base64url");
    await prisma.adminUser.create({ data: { email, name: "Mağaza Sahibi", role: "OWNER", passwordHash: await hash(password, 12) } });
    console.log(`\nOwner admin created: ${email}`);
    if (!process.env.ADMIN_PASSWORD?.trim()) console.log(`Generated password (shown once): ${password}\nChange it after first login.\n`);
  }

  console.log(`Seed complete: ${categories.length} categories, ${created} new products.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
