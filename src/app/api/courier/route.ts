import { NextResponse, type NextRequest } from "next/server";
import { isAdminRequest } from "@/lib/server-auth";
import { configuredProviders, createParcel, trackParcel } from "@/server/couriers";
import type { Provider } from "@/server/couriers/types";

export const runtime = "nodejs";

const PROVIDERS: Provider[] = ["steadfast", "pathao", "redx"];

/** GET: which couriers are connected (true/false only, never the keys). */
export async function GET(req: NextRequest) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({ providers: configuredProviders() });
}

/** POST { action: "create" | "track", provider, ... }. Courier keys stay on the server. */
export async function POST(req: NextRequest) {
  if (!isAdminRequest(req)) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const provider = body?.provider as Provider;
  if (!PROVIDERS.includes(provider)) return NextResponse.json({ error: "Unknown courier." }, { status: 400 });
  if (!configuredProviders()[provider]) return NextResponse.json({ error: `${provider} is not connected. Add its keys to .env.local.` }, { status: 400 });

  try {
    if (body.action === "create") return NextResponse.json(await createParcel(provider, body.parcel));
    if (body.action === "track") return NextResponse.json({ trackingStatus: await trackParcel(provider, String(body.consignmentId)) });
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: (e as Error).message }, { status: 502 });
  }
}
