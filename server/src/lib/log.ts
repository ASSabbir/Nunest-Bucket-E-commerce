/** One JSON line per event. Never pass passwords, tokens, OTPs or full phone numbers. */
type Fields = Record<string, unknown>;
const out = (level: string, event: string, f?: Fields) =>
  // eslint-disable-next-line no-console
  console[level === "error" ? "error" : "log"](JSON.stringify({ t: new Date().toISOString(), level, event, ...f }));

export const log = {
  info: (event: string, f?: Fields) => out("info", event, f),
  warn: (event: string, f?: Fields) => out("warn", event, f),
  error: (event: string, f?: Fields) => out("error", event, f),
};

/** 01712345678 -> 017****5678 */
export const maskPhone = (p: string) => (p.length >= 8 ? `${p.slice(0, 3)}****${p.slice(-4)}` : "***");
