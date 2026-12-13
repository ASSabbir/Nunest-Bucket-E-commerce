import type { NextRequest } from "next/server";
import { env } from "../env";

/**
 * Real client IP. Only trusts headers according to TRUST_PROXY, because a client can send
 * any X-Forwarded-For it likes. Wrong setting here = rate limits can be bypassed.
 */
export function clientIp(req: NextRequest): string {
  const mode = env().TRUST_PROXY;
  if (mode === "cloudflare") return req.headers.get("cf-connecting-ip")?.trim() || "unknown";
  const m = /^proxy:(\d+)$/.exec(mode);
  if (m) {
    const hops = Number(m[1]);
    const parts = (req.headers.get("x-forwarded-for") ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    return parts[parts.length - hops] ?? "unknown";
  }
  return req.headers.get("x-real-ip")?.trim() || req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "dev";
}
