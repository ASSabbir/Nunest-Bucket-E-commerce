import { and, asc, desc, eq, ne } from "drizzle-orm";
import { getDb, schema } from "@/lib/db";
import { badRequest } from "@/lib/errors";
import { cleanHtml, cleanText } from "@/lib/domain/sanitize";
import { slugify } from "@/lib/domain/slug";
import { categoryInput, couponInput, campaignInput, announcementInput, productInput, sliderInput } from "@/lib/validation";
import { toAnnouncement, toCampaign, toCategory, toCoupon, toProduct, toSlider } from "@/lib/serialize";
import { crud } from "./crud";

type DbT = Awaited<ReturnType<typeof getDb>>;

/** Slug from the name unless one was given; adds -2, -3... when taken by a different item. */
async function uniqueSlug(db: DbT, table: typeof schema.products | typeof schema.categories, id: string, wanted: string) {
  const base = slugify(wanted);
  for (let i = 1; i < 50; i++) {
    const candidate = i === 1 ? base : `${base}-${i}`;
    const hit = await db.select({ id: table.id }).from(table).where(and(eq(table.slug, candidate), ne(table.id, id))).limit(1);
    if (!hit.length) return candidate;
  }
  return `${base}-${id.slice(-6)}`;
}

export const productsCrud = crud({
  entity: "product", table: schema.products, orderBy: [desc(schema.products.createdAt)], input: productInput, serialize: toProduct,
  async toRow(i, db, existing) {
    const salePrice = i.salePrice ?? null;
    if (salePrice !== null && salePrice >= i.price) throw badRequest("Sale price must be lower than the regular price.");
    return {
      id: i.id, slug: await uniqueSlug(db, schema.products, i.id, i.slug?.trim() || i.name), name: cleanText(i.name, 200), categoryId: i.categoryId,
      description: cleanHtml(i.description), specifications: i.specifications.map((s) => ({ label: cleanText(s.label, 100), value: cleanText(s.value, 300) })),
      price: i.price, salePrice, stock: i.stock, images: i.images, videos: i.videos,
      variants: i.variants.map((v) => ({ name: cleanText(v.name, 50), options: v.options.map((o) => cleanText(o, 50)) })),
      isFeatured: i.isFeatured, isBestSeller: i.isBestSeller, isNewArrival: i.isNewArrival, isFreeDelivery: i.isFreeDelivery, status: i.status,
      rating: i.rating, reviews: i.reviews.map((r) => ({ ...r, author: cleanText(r.author, 100), comment: cleanText(r.comment, 1000) })), sold: i.sold,
      seo: i.seo ? { title: i.seo.title ? cleanText(i.seo.title, 200) : undefined, description: i.seo.description ? cleanText(i.seo.description, 400) : undefined } : null,
    } as never;
  },
});

export const categoriesCrud = crud({
  entity: "category", table: schema.categories, orderBy: [asc(schema.categories.sortOrder)], input: categoryInput, serialize: toCategory,
  async toRow(i, db) {
    return {
      id: i.id, name: cleanText(i.name, 100), slug: await uniqueSlug(db, schema.categories, i.id, i.slug?.trim() || i.name),
      description: cleanHtml(i.description), image: i.image, sortOrder: i.sortOrder, active: i.active,
      seo: i.seo ? { title: i.seo.title ? cleanText(i.seo.title, 200) : undefined, description: i.seo.description ? cleanText(i.seo.description, 400) : undefined } : null,
    } as never;
  },
});

export const slidersCrud = crud({
  entity: "slider", table: schema.sliders, orderBy: [asc(schema.sliders.position)], input: sliderInput, serialize: toSlider,
  toRow: (i) => ({
    id: i.id, title: cleanText(i.title, 200), heading: cleanText(i.heading, 200), subtitle: cleanText(i.subtitle, 500),
    desktopImage: i.desktopImage, mobileImage: i.mobileImage, ctaText: cleanText(i.ctaText, 60), ctaUrl: i.ctaUrl,
    position: i.position, startDate: i.startDate, endDate: i.endDate, active: i.active, placement: i.placement ?? null,
  }) as never,
});

export const announcementsCrud = crud({
  entity: "announcement", table: schema.announcements, orderBy: [asc(schema.announcements.position)], input: announcementInput, serialize: toAnnouncement,
  toRow: (i) => ({ id: i.id, text: cleanText(i.text, 200), link: i.link || null, active: i.active, position: i.position }) as never,
});

export const couponsCrud = crud({
  entity: "coupon", table: schema.coupons, orderBy: [asc(schema.coupons.code)], input: couponInput, serialize: toCoupon,
  toRow: (i) => ({
    id: i.id, code: i.code, type: i.type, value: i.value, minimumOrder: i.minimumOrder, maximumDiscount: i.maximumDiscount,
    usageLimit: i.usageLimit, usedCount: i.usedCount, startDate: i.startDate, endDate: i.endDate, active: i.active, restrictions: i.restrictions ?? null,
  }) as never,
});

export const campaignsCrud = crud({
  entity: "campaign", table: schema.campaigns, orderBy: [asc(schema.campaigns.title)], input: campaignInput, serialize: toCampaign,
  toRow: (i) => ({ id: i.id, title: cleanText(i.title, 200), productIds: i.productIds, minimumOrderAmount: i.minimumOrderAmount, startDate: i.startDate, endDate: i.endDate, active: i.active }) as never,
});
