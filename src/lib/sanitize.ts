// Rich text safety. Descriptions are written in the admin editor and shown on the store,
// so they are cleaned with an allow-list: only simple formatting tags survive, never scripts or event handlers.

const ALLOWED = new Set(["p", "br", "strong", "b", "em", "i", "u", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "a", "hr"]);
const VOID = new Set(["br", "hr"]);

/** Keep only allowed formatting tags. Anything else is removed. Links are limited to safe addresses. */
export function sanitizeHtml(input: string): string {
  if (!input) return "";
  const cleaned = input
    .replace(/<(script|style|iframe|object|embed|svg|math)[\s\S]*?<\/\1\s*>/gi, "")
    .replace(/<!--[\s\S]*?-->/g, "");

  return cleaned.split(/(<[^>]*>)/g).map((token) => {
    if (!token.startsWith("<") || !token.endsWith(">")) return token.replace(/</g, "&lt;"); // plain text
    const match = /^<\s*(\/?)\s*([a-z0-9]+)([^>]*)>$/i.exec(token);
    if (!match) return "";
    const [, closing, rawName, attrs] = match;
    const name = rawName.toLowerCase();
    if (!ALLOWED.has(name)) return "";
    if (closing) return VOID.has(name) ? "" : `</${name}>`;
    if (name === "a") {
      const href = /href\s*=\s*(?:"([^"]*)"|'([^']*)')/i.exec(attrs);
      const url = (href?.[1] ?? href?.[2] ?? "").trim();
      return /^(https?:|mailto:|tel:|\/|#)/i.test(url) ? `<a href="${url.replace(/"/g, "&quot;")}" target="_blank" rel="noopener noreferrer">` : "<a>";
    }
    return `<${name}>`;
  }).join("");
}

/** Plain text from rich text (for cards, search and meta descriptions). */
export function stripHtml(input: string): string {
  return sanitizeHtml(input ?? "")
    .replace(/<\/(p|h[2-4]|li|blockquote)>/gi, " ").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")
    .replace(/\s+/g, " ").trim();
}

const escapeText = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** Old descriptions are plain text. This turns them into paragraphs so the editor and the store can show them. */
export function toHtml(value: string): string {
  if (!value) return "";
  if (/<\/?[a-z][\s\S]*>/i.test(value)) return value;
  return value.split(/\n{2,}/).map((p) => `<p>${escapeText(p).replace(/\n/g, "<br>")}</p>`).join("");
}
