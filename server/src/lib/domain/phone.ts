// Bangladesh mobile: 01XXXXXXXXX, optionally +88 / 88 in front. Stored without the prefix.
export const phoneRegex = /^(?:\+?88)?01[3-9]\d{8}$/;
export const normalisePhone = (p: string) => p.trim().replace(/[\s-]/g, "").replace(/^\+?88/, "");
export const isValidPhone = (p: string) => phoneRegex.test(p.trim().replace(/[\s-]/g, ""));
