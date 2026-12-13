import sanitizeHtml from "sanitize-html";

/** Rich-text descriptions: keep simple formatting only. Everything else (scripts, styles, handlers) is removed. */
export const cleanHtml = (html: string) =>
  sanitizeHtml(html, {
    allowedTags: ["p", "br", "strong", "b", "em", "i", "u", "h2", "h3", "h4", "ul", "ol", "li", "blockquote", "a"],
    allowedAttributes: { a: ["href", "title", "target", "rel"] },
    allowedSchemes: ["http", "https", "mailto", "tel"],
    allowProtocolRelative: false,
    transformTags: { a: (tag, attribs) => ({ tagName: "a", attribs: { ...attribs, rel: "noopener noreferrer nofollow", target: "_blank" } }) },
  }).slice(0, 20000);

/** Plain text only (names, messages, notes). Removes all tags. */
export const cleanText = (s: string, max = 2000) => sanitizeHtml(s, { allowedTags: [], allowedAttributes: {} }).replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").trim().slice(0, max);
