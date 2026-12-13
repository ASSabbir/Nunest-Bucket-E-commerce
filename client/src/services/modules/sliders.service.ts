import { dataAdapter } from "../adapters";
import { activeSliders } from "@/lib/catalog";
import type { Slider } from "@/types";

export const slidersService = {
  list: async () => (await dataAdapter.sliders.list()).sort((a, b) => a.position - b.position),
  listActive: async () => activeSliders(await dataAdapter.sliders.list()),
  save: (s: Slider) => dataAdapter.sliders.upsert(s),
  remove: (id: string) => dataAdapter.sliders.remove(id),
};
