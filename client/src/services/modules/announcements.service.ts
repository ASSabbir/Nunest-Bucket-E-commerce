import { dataAdapter } from "../adapters";
import type { Announcement } from "@/types";

export const announcementsService = {
  list: async () => (await dataAdapter.announcements.list()).sort((a, b) => a.position - b.position),
  listActive: async () => (await announcementsService.list()).filter((a) => a.active),
  save: (a: Announcement) => dataAdapter.announcements.upsert(a),
  remove: (id: string) => dataAdapter.announcements.remove(id),
};
