import { tooMany, unavailable } from "../errors";
import { kv } from "../kv";
import { log } from "../log";

/**
 * Fixed-window rate limit. Throws 429 when exceeded.
 * `sensitive` (login, OTP, coupons...) FAILS CLOSED: if Redis is down the request is refused.
 * Others fail open so a Redis blip does not take the shop offline.
 */
export async function rateLimit(name: string, key: string, max: number, windowSec: number, sensitive = false): Promise<void> {
  let count: number, ttl = windowSec;
  try {
    count = await kv().incr(`rl:${name}:${key}`, windowSec);
    if (count > max) ttl = Math.max(1, await kv().ttl(`rl:${name}:${key}`));
  } catch (e) {
    log.error("ratelimit_store_error", { name, err: (e as Error).message });
    if (sensitive) throw unavailable();
    return;
  }
  if (count > max) throw tooMany(ttl);
}
