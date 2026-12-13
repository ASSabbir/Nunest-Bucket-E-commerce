export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { announcementsCrud } from "@/services/catalog";

export const PUT = announcementsCrud.put;
export const DELETE = announcementsCrud.del;
