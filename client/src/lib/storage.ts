// Safe localStorage helpers. Every key is versioned so fixture changes can invalidate stale data.
export const DATA_VERSION = "v1";
export const storageKey = (name: string) => `nunest:${DATA_VERSION}:${name}`;

export function readJSON<T>(key: string): T | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}

export function writeJSON(key: string, value: unknown) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked: demo data simply won't persist */
  }
}
