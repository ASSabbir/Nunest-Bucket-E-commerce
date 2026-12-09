import type { VariantGroup } from "@/types";

// Small text <-> data converters used by the admin forms.

/** "Size: S, M, L | Colour: Black, Navy"  ->  [{name:"Size",options:[...]}, ...] */
export function parseVariants(text: string): VariantGroup[] {
  return text.split("|").map((part) => part.trim()).filter(Boolean).map((part) => {
    const [name, opts = ""] = part.split(":");
    return { name: name.trim(), options: opts.split(",").map((o) => o.trim()).filter(Boolean) };
  }).filter((g) => g.name && g.options.length);
}
export const stringifyVariants = (v: VariantGroup[]) => v.map((g) => `${g.name}: ${g.options.join(", ")}`).join(" | ");

/** "Material: Cotton | Care: Wash cold" */
export function parseSpecs(text: string) {
  return text.split("|").map((p) => p.trim()).filter(Boolean).map((p) => {
    const [label, ...rest] = p.split(":");
    return { label: label.trim(), value: rest.join(":").trim() };
  });
}
export const stringifySpecs = (s: { label: string; value: string }[]) => s.map((x) => `${x.label}: ${x.value}`).join(" | ");

export const parseList = (text: string) => text.split(",").map((s) => s.trim()).filter(Boolean);
