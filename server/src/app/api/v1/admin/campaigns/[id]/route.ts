export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { campaignsCrud } from "@/services/catalog";

export const PUT = campaignsCrud.put;
export const DELETE = campaignsCrud.del;
