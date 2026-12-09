import { dataAdapter } from "../adapters";
import type { Campaign } from "@/types";

export const campaignsService = {
  list: () => dataAdapter.campaigns.list(),
  save: (c: Campaign) => dataAdapter.campaigns.upsert(c),
  remove: (id: string) => dataAdapter.campaigns.remove(id),
};
