import clsx, { type ClassValue } from "clsx";

/** Join class names conditionally. */
export const cn = (...inputs: ClassValue[]) => clsx(inputs);

/** 1250 -> "৳1,250". Fixed locale so server and browser always match. */
export const formatTaka = (n: number) => `৳${Math.round(n).toLocaleString("en-US")}`;

export const discountPercent = (price: number, sale?: number) =>
  sale && sale < price ? Math.round(((price - sale) / price) * 100) : 0;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });

/** Makes a slug that no other item already uses: "socks", "socks-2", "socks-3"... */
export function uniqueSlug(base: string, taken: string[]) {
  const root = slugify(base) || "item";
  let slug = root, n = 2;
  while (taken.includes(slug)) slug = `${root}-${n++}`;
  return slug;
}

export const slugify = (s: string) =>
  s.toLowerCase().replace(/'/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
