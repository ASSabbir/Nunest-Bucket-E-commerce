import { schema } from "./db";
import type { OrderStatus, ZoneId } from "./domain/types";

type P = typeof schema.products.$inferSelect;
type O = typeof schema.orders.$inferSelect;
type C = typeof schema.customers.$inferSelect;
type Cp = typeof schema.coupons.$inferSelect;
type S = typeof schema.sliders.$inferSelect;
type Sh = typeof schema.shipments.$inferSelect;
type A = typeof schema.announcements.$inferSelect;

const u = <T>(v: T | null | undefined) => (v === null ? undefined : v);

// These produce EXACTLY the shapes in the frontend's src/types/index.ts.
export const toProduct = (r: P) => ({
  id: r.id, slug: r.slug, name: r.name, categoryId: r.categoryId, description: r.description, specifications: r.specifications,
  price: r.price, salePrice: u(r.salePrice), stock: r.stock, images: r.images, videos: r.videos, variants: r.variants,
  isFeatured: r.isFeatured, isBestSeller: r.isBestSeller, isNewArrival: r.isNewArrival, isFreeDelivery: r.isFreeDelivery,
  status: r.status as "active" | "draft", rating: r.rating, reviews: r.reviews, sold: r.sold, createdAt: r.createdAt.toISOString(), seo: u(r.seo),
});

export const toCategory = (r: typeof schema.categories.$inferSelect) => ({
  id: r.id, name: r.name, slug: r.slug, description: r.description, image: r.image, sortOrder: r.sortOrder, active: r.active, seo: u(r.seo),
});

export const toSlider = (r: S) => ({
  id: r.id, title: r.title, heading: r.heading, subtitle: r.subtitle, desktopImage: r.desktopImage, mobileImage: r.mobileImage,
  ctaText: r.ctaText, ctaUrl: r.ctaUrl, position: r.position, startDate: r.startDate, endDate: r.endDate, active: r.active, placement: u(r.placement),
});

export const toAnnouncement = (r: A) => ({ id: r.id, text: r.text, link: u(r.link), active: r.active, position: r.position });

export const toCoupon = (r: Cp) => ({
  id: r.id, code: r.code, type: r.type as "fixed" | "percentage", value: r.value, minimumOrder: r.minimumOrder, maximumDiscount: r.maximumDiscount,
  usageLimit: r.usageLimit, usedCount: r.usedCount, startDate: r.startDate, endDate: r.endDate, active: r.active, restrictions: u(r.restrictions),
});

export const toCampaign = (r: typeof schema.campaigns.$inferSelect) => ({
  id: r.id, title: r.title, productIds: r.productIds, minimumOrderAmount: r.minimumOrderAmount, startDate: r.startDate, endDate: r.endDate, active: r.active,
});

export const toOrder = (r: O) => ({
  id: r.id, orderNumber: r.orderNumber,
  customer: { fullName: r.customerName, phone: r.customerPhone, email: u(r.customerEmail) },
  address: r.address, items: r.items, subtotal: r.subtotal, couponCode: r.couponCode, couponDiscount: r.couponDiscount,
  deliveryFee: r.deliveryFee, freeDeliveryDiscount: r.freeDeliveryDiscount, total: r.total, paymentMethod: "cod" as const,
  zone: r.zone as ZoneId, status: r.status as OrderStatus, statusHistory: r.statusHistory, notes: r.notes, createdAt: r.createdAt.toISOString(),
});

/** What a customer (not staff) may see: internal staff notes are hidden. */
export const toCustomerOrder = (r: O) => ({ ...toOrder(r), notes: [] as string[], statusHistory: r.statusHistory.map(({ status, at }) => ({ status, at, actor: "" })) });

export const toCustomer = (r: C) => ({
  id: r.id, name: r.name, phone: r.phone, email: u(r.email), addresses: r.addresses, createdAt: r.createdAt.toISOString(),
});

export const toShipment = (r: Sh) => ({
  id: r.id, orderId: r.orderId, provider: r.provider as "steadfast" | "pathao" | "redx", consignmentId: r.consignmentId,
  trackingStatus: r.trackingStatus, history: r.history, live: r.live,
});
