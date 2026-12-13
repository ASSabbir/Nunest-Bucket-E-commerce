export const dynamic = "force-dynamic";
export const runtime = "nodejs";

import { campaignsCrud } from "@/services/catalog";

export const GET = campaignsCrud.list;
