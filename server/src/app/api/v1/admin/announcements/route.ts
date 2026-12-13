export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { announcementsCrud } from "@/services/catalog";

export const GET = announcementsCrud.list;
