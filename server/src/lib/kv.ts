import Redis from "ioredis";
import { env } from "./env";

/**
 * The small key-value surface the app needs (rate limits, OTPs, revoked sessions, login challenges).
 * Production = Redis. Development = in-memory (REDIS_URL=memory://), refused in production by env().
 */
export interface KV {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSec?: number): Promise<void>;
  setNx(key: string, value: string, ttlSec: number): Promise<boolean>;
  del(key: string): Promise<void>;
  getDel(key: string): Promise<string | null>;
  /** Fixed-window counter: increments and starts the window on first hit. Returns the new count. */
  incr(key: string, windowSec: number): Promise<number>;
  ttl(key: string): Promise<number>;
  ping(): Promise<boolean>;
}

const INCR_LUA = `local c = redis.call('INCR', KEYS[1]) if c == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end return c`;

class RedisKV implements KV {
  private r: Redis;
  constructor(url: string) {
    this.r = new Redis(url, {
      maxRetriesPerRequest: 2, enableOfflineQueue: true, connectTimeout: 5000, commandTimeout: 3000, lazyConnect: false,
      retryStrategy: (n) => Math.min(n * 200, 2000),
    });
    this.r.on("error", () => { /* surfaced per-command; avoids unhandled error events */ });
  }
  get = (k: string) => this.r.get(k);
  async set(k: string, v: string, ttl?: number) { if (ttl) await this.r.set(k, v, "EX", ttl); else await this.r.set(k, v); }
  async setNx(k: string, v: string, ttl: number) { return (await this.r.set(k, v, "EX", ttl, "NX")) === "OK"; }
  async del(k: string) { await this.r.del(k); }
  getDel = (k: string) => this.r.getdel(k);
  async incr(k: string, w: number) { return Number(await this.r.eval(INCR_LUA, 1, k, String(w))); }
  ttl = (k: string) => this.r.ttl(k);
  async ping() { return (await this.r.ping()) === "PONG"; }
}

class MemoryKV implements KV {
  private m = new Map<string, { v: string; exp: number }>();
  private live(k: string) {
    const e = this.m.get(k);
    if (!e) return undefined;
    if (e.exp && e.exp <= Date.now()) { this.m.delete(k); return undefined; }
    return e;
  }
  async get(k: string) { return this.live(k)?.v ?? null; }
  async set(k: string, v: string, ttl?: number) { this.m.set(k, { v, exp: ttl ? Date.now() + ttl * 1000 : 0 }); }
  async setNx(k: string, v: string, ttl: number) { if (this.live(k)) return false; await this.set(k, v, ttl); return true; }
  async del(k: string) { this.m.delete(k); }
  async getDel(k: string) { const v = this.live(k)?.v ?? null; this.m.delete(k); return v; }
  async incr(k: string, w: number) {
    const e = this.live(k);
    if (!e) { this.m.set(k, { v: "1", exp: Date.now() + w * 1000 }); return 1; }
    e.v = String(Number(e.v) + 1);
    return Number(e.v);
  }
  async ttl(k: string) { const e = this.live(k); return e ? (e.exp ? Math.ceil((e.exp - Date.now()) / 1000) : -1) : -2; }
  async ping() { return true; }
}

const g = globalThis as unknown as { __nbKv?: KV };

export function kv(): KV {
  if (g.__nbKv) return g.__nbKv;
  const url = env().REDIS_URL;
  g.__nbKv = url.startsWith("memory://") ? new MemoryKV() : new RedisKV(url);
  return g.__nbKv;
}
