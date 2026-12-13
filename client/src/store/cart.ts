import { create } from "zustand";
import { persist } from "zustand/middleware";
import { storageKey } from "@/lib/storage";
import type { Product } from "@/types";
import { unitPrice } from "@/lib/pricing";

export interface CartItem {
  key: string;            // productId + chosen variants, so the same product in two sizes = two lines
  productId: string; categoryId: string; slug: string; name: string; image: string;
  unitPrice: number; quantity: number; stock: number; variants: Record<string, string>;
}

interface CartState {
  items: CartItem[];
  couponCode: string | null;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  add: (product: Product, quantity: number, variants: Record<string, string>) => void;
  setQuantity: (key: string, quantity: number) => void;
  setVariants: (key: string, variants: Record<string, string>) => void;
  remove: (key: string) => void;
  setCoupon: (code: string | null) => void;
  clear: () => void;
}

export const makeCartKey = (productId: string, variants: Record<string, string>) =>
  `${productId}|${Object.entries(variants).sort().map(([k, v]) => `${k}:${v}`).join(",")}`;

const clamp = (qty: number, stock: number) => Math.max(1, Math.min(qty, Math.max(stock, 1)));

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      couponCode: null,
      drawerOpen: false,
      openDrawer: () => set({ drawerOpen: true }),
      closeDrawer: () => set({ drawerOpen: false }),
      add: (product, quantity, variants) =>
        set((s) => {
          const key = makeCartKey(product.id, variants);
          const existing = s.items.find((i) => i.key === key);
          if (existing) {
            return { drawerOpen: true, items: s.items.map((i) => (i.key === key ? { ...i, quantity: clamp(i.quantity + quantity, i.stock) } : i)) };
          }
          const item: CartItem = {
            key, productId: product.id, categoryId: product.categoryId, slug: product.slug, name: product.name,
            image: product.images[0] ?? "", unitPrice: unitPrice(product), stock: product.stock,
            quantity: clamp(quantity, product.stock), variants,
          };
          return { drawerOpen: true, items: [...s.items, item] };
        }),
      setQuantity: (key, quantity) =>
        set((s) => ({ items: s.items.map((i) => (i.key === key ? { ...i, quantity: clamp(quantity, i.stock) } : i)) })),
      setVariants: (key, variants) =>
        set((s) => {
          const item = s.items.find((i) => i.key === key);
          if (!item) return s;
          const newKey = makeCartKey(item.productId, variants);
          const rest = s.items.filter((i) => i.key !== key);
          const twin = rest.find((i) => i.key === newKey);
          // If that variant is already in the cart, merge the two lines.
          if (twin) return { items: rest.map((i) => (i.key === newKey ? { ...i, quantity: clamp(i.quantity + item.quantity, i.stock) } : i)) };
          return { items: s.items.map((i) => (i.key === key ? { ...i, key: newKey, variants } : i)) };
        }),
      remove: (key) => set((s) => ({ items: s.items.filter((i) => i.key !== key) })),
      setCoupon: (couponCode) => set({ couponCode }),
      clear: () => set({ items: [], couponCode: null }),
    }),
    // Only the bag itself is saved; the drawer always starts closed.
    { name: storageKey("cart"), partialize: (s) => ({ items: s.items, couponCode: s.couponCode }) as never },
  ),
);

export const selectCount = (s: CartState) => s.items.reduce((n, i) => n + i.quantity, 0);
