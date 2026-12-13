"use client";
import { Bold, Heading2, Heading3, ImagePlus, Italic, Link2, List, ListOrdered, Loader2, Plus, Quote, Redo2, RemoveFormatting, Trash2, Underline, Undo2, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/common/ProductImage";
import { cn } from "@/lib/format";
import { sanitizeHtml, stripHtml, toHtml } from "@/lib/sanitize";
import { uploadImage } from "@/lib/upload";
import type { VariantGroup } from "@/types";

/** Upload button + the saved path. Files are stored inside this project (public/uploads). */
function useUploader(onUploaded: (url: string) => void) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const pick = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files)) onUploaded(await uploadImage(file));
      toast.success(files.length > 1 ? "Images uploaded" : "Image uploaded");
    } catch (e) { toast.error((e as Error).message); }
    setBusy(false);
    if (input.current) input.current.value = "";
  };
  return { input, busy, pick };
}

export function ImageInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const { input, busy, pick } = useUploader(onChange);
  return (
    <div className="flex flex-wrap items-start gap-4">
      <div className="relative h-28 w-40 shrink-0 overflow-hidden rounded-xl border border-border bg-secondary">
        {value ? <ProductImage src={value} alt="Preview" sizes="160px" /> : <span className="grid h-full place-items-center text-xs text-muted">No image</span>}
      </div>
      <div className="min-w-[200px] flex-1 space-y-2">
        <input ref={input} type="file" accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" onChange={(e) => pick(e.target.files)} />
        <div className="flex gap-2">
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="btn-outline btn-sm">{busy ? <Loader2 size={14} className="animate-spin" /> : <ImagePlus size={14} />} {value ? "Replace image" : "Upload image"}</button>
          {value && <button type="button" onClick={() => onChange("")} className="btn-sm btn text-danger">Remove</button>}
        </div>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder="or paste an image path" aria-label="Image path" className="input min-h-10 text-xs" />
        <p className="text-xs text-muted">JPG, PNG, WebP, AVIF or GIF up to 5 MB. Saved in your project's public/uploads folder.</p>
      </div>
    </div>
  );
}

export function ImagesInput({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
  const { input, busy, pick } = useUploader((url) => { valueRef.current = [...valueRef.current, url]; onChange(valueRef.current); });
  // Keep the latest list available when several files finish one after another.
  const valueRef = useRef(value); valueRef.current = value;
  const [path, setPath] = useState("");
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {value.map((src, i) => (
          <div key={`${src}-${i}`} className="group relative h-24 w-24 overflow-hidden rounded-xl border border-border bg-secondary">
            <ProductImage src={src} alt={`Image ${i + 1}`} sizes="96px" />
            {i === 0 && <span className="absolute bottom-1 left-1 rounded bg-primary px-1.5 py-0.5 text-[10px] font-bold text-primary-foreground">Main</span>}
            <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute right-1 top-1 grid h-6 w-6 place-items-center rounded-full bg-background/95 opacity-0 shadow transition-opacity group-hover:opacity-100 focus:opacity-100"><X size={13} /></button>
          </div>
        ))}
        <button type="button" onClick={() => input.current?.click()} disabled={busy}
          className="grid h-24 w-24 place-items-center rounded-xl border-2 border-dashed border-border text-muted transition-colors hover:border-foreground hover:text-foreground">
          {busy ? <Loader2 className="animate-spin" size={20} /> : <span className="grid justify-items-center gap-1 text-[11px] font-medium"><ImagePlus size={20} />Upload</span>}
        </button>
      </div>
      <input ref={input} type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif" className="sr-only" onChange={(e) => pick(e.target.files)} />
      <div className="flex gap-2">
        <input value={path} onChange={(e) => setPath(e.target.value)} placeholder="or paste an image path, e.g. /images/products/a.jpg" aria-label="Image path" className="input min-h-10 text-xs" />
        <button type="button" className="btn-outline btn-sm" onClick={() => { if (path.trim()) { onChange([...value, path.trim()]); setPath(""); } }}>Add</button>
      </div>
      <p className="text-xs text-muted">The first image is the main one. The second shows when a shopper hovers a product.</p>
    </div>
  );
}

export function VariantsInput({ value, onChange }: { value: VariantGroup[]; onChange: (v: VariantGroup[]) => void }) {
  const update = (i: number, patch: Partial<VariantGroup>) => onChange(value.map((g, j) => (j === i ? { ...g, ...patch } : g)));
  return (
    <div className="space-y-3">
      {value.map((g, i) => (
        <div key={i} className="grid gap-2 rounded-xl border border-border p-3 sm:grid-cols-[170px_1fr_auto]">
          <input value={g.name} onChange={(e) => update(i, { name: e.target.value })} placeholder="Name (Size)" aria-label="Variant name" className="input min-h-10" />
          <input defaultValue={g.options.join(", ")} onBlur={(e) => update(i, { options: e.target.value.split(",").map((o) => o.trim()).filter(Boolean) })}
            placeholder="Options, separated by commas (S, M, L)" aria-label="Variant options" className="input min-h-10" />
          <button type="button" aria-label="Remove variant" onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid h-10 w-10 place-items-center rounded-lg text-danger hover:bg-danger/10"><Trash2 size={16} /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { name: "", options: [] }])} className="btn-outline btn-sm"><Plus size={14} /> Add variant (size, colour...)</button>
    </div>
  );
}

export function SpecsInput({ value, onChange }: { value: { label: string; value: string }[]; onChange: (v: { label: string; value: string }[]) => void }) {
  const update = (i: number, patch: Partial<{ label: string; value: string }>) => onChange(value.map((s, j) => (j === i ? { ...s, ...patch } : s)));
  return (
    <div className="space-y-2">
      {value.map((s, i) => (
        <div key={i} className="grid grid-cols-[1fr_1.4fr_auto] gap-2">
          <input value={s.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Label (Material)" aria-label="Specification label" className="input min-h-10" />
          <input value={s.value} onChange={(e) => update(i, { value: e.target.value })} placeholder="Value (Combed cotton)" aria-label="Specification value" className="input min-h-10" />
          <button type="button" aria-label="Remove row" onClick={() => onChange(value.filter((_, j) => j !== i))} className="grid h-10 w-10 place-items-center rounded-lg text-danger hover:bg-danger/10"><Trash2 size={16} /></button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...value, { label: "", value: "" }])} className="btn-outline btn-sm"><Plus size={14} /> Add row</button>
    </div>
  );
}

/** On/off switch used for flags like Featured and Active. */
export function Toggle({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} onClick={() => onChange(!checked)}
      className={cn("flex w-full items-center justify-between gap-4 rounded-xl border p-3.5 text-left transition-colors", checked ? "border-foreground bg-secondary" : "border-border hover:border-foreground/40")}>
      <span><span className="block text-sm font-semibold">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span>
      <span className={cn("relative h-6 w-11 shrink-0 rounded-full transition-colors", checked ? "bg-foreground" : "bg-border")}>
        <span className={cn("absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-300", checked ? "left-[22px]" : "left-0.5")} />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ rich text editor */

/**
 * Simple rich text editor (bold, headings, lists, links...). The result is saved as clean HTML.
 * It uses the browser's built-in editing commands, so it adds no extra libraries.
 */
export function RichTextEditor({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const selection = useRef<Range | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);
  const [url, setUrl] = useState("https://");

  // Load the value in once, and again if it changes from outside while the editor is not focused.
  useEffect(() => {
    const el = ref.current;
    if (el && document.activeElement !== el && el.innerHTML !== toHtml(value)) el.innerHTML = toHtml(value);
  }, [value]);

  const emit = () => {
    const html = sanitizeHtml(ref.current?.innerHTML ?? "");
    onChange(stripHtml(html) === "" ? "" : html);
  };
  const run = (command: string, arg?: string) => { ref.current?.focus(); document.execCommand(command, false, arg); emit(); };

  const tools: { icon: typeof Bold; label: string; run: () => void }[] = [
    { icon: Bold, label: "Bold", run: () => run("bold") },
    { icon: Italic, label: "Italic", run: () => run("italic") },
    { icon: Underline, label: "Underline", run: () => run("underline") },
    { icon: Heading2, label: "Large heading", run: () => run("formatBlock", "<h2>") },
    { icon: Heading3, label: "Small heading", run: () => run("formatBlock", "<h3>") },
    { icon: List, label: "Bullet list", run: () => run("insertUnorderedList") },
    { icon: ListOrdered, label: "Numbered list", run: () => run("insertOrderedList") },
    { icon: Quote, label: "Quote", run: () => run("formatBlock", "<blockquote>") },
    { icon: Link2, label: "Add link", run: () => { const s = window.getSelection(); selection.current = s && s.rangeCount ? s.getRangeAt(0).cloneRange() : null; setLinkOpen((v) => !v); } },
    { icon: RemoveFormatting, label: "Clear formatting", run: () => { run("removeFormat"); run("formatBlock", "<p>"); } },
    { icon: Undo2, label: "Undo", run: () => run("undo") },
    { icon: Redo2, label: "Redo", run: () => run("redo") },
  ];

  const applyLink = () => {
    ref.current?.focus();
    const s = window.getSelection();
    if (selection.current && s) { s.removeAllRanges(); s.addRange(selection.current); }
    if (url.trim() && url.trim() !== "https://") document.execCommand("createLink", false, url.trim());
    setLinkOpen(false); setUrl("https://"); emit();
  };

  return (
    <div className="overflow-hidden rounded-xl border border-border focus-within:border-foreground focus-within:shadow-[0_0_0_4px_rgb(185_154_114/0.25)]">
      {/* onMouseDown keeps the text selection while a button is pressed */}
      <div className="flex flex-wrap items-center gap-0.5 border-b border-border bg-secondary/60 p-1.5" role="toolbar" aria-label="Text formatting">
        {tools.map(({ icon: Icon, label, run: action }, i) => (
          <span key={label} className="contents">
            {(i === 3 || i === 5 || i === 8 || i === 10) && <span className="mx-1 h-5 w-px bg-border" aria-hidden />}
            <button type="button" title={label} aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={action}
              className="grid h-8 w-8 place-items-center rounded-lg text-foreground/70 transition-colors hover:bg-background hover:text-foreground"><Icon size={16} /></button>
          </span>
        ))}
      </div>
      {linkOpen && (
        <div className="flex gap-2 border-b border-border bg-background p-2">
          <input value={url} onChange={(e) => setUrl(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); applyLink(); } }} placeholder="https://example.com" aria-label="Link address" className="input min-h-9 text-sm" autoFocus />
          <button type="button" onClick={applyLink} className="btn-primary btn-sm">Add link</button>
        </div>
      )}
      <div
        ref={ref} contentEditable suppressContentEditableWarning role="textbox" aria-multiline aria-label="Description" data-placeholder="Write something helpful…"
        onInput={emit} onBlur={emit}
        onPaste={(e) => { e.preventDefault(); document.execCommand("insertText", false, e.clipboardData.getData("text/plain")); }}
        className="rich rich-editor min-h-[160px] max-h-[360px] overflow-y-auto bg-background p-4 text-sm focus:outline-none"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ pick from a list OR type IDs */
export interface PickerOption { value: string; label: string; image?: string }

export function PickerInput({ options, value, onChange, noun }: { options: PickerOption[]; value: string[]; onChange: (v: string[]) => void; noun: string }) {
  const [mode, setMode] = useState<"list" | "ids">("list");
  const [query, setQuery] = useState("");
  const [idsText, setIdsText] = useState(value.join(", "));
  const known = new Set(options.map((o) => o.value));
  const shown = options.filter((o) => o.label.toLowerCase().includes(query.toLowerCase()) || o.value.toLowerCase().includes(query.toLowerCase()));
  const toggle = (id: string) => onChange(value.includes(id) ? value.filter((v) => v !== id) : [...value, id]);
  const unknown = value.filter((v) => !known.has(v));

  const tab = (id: "list" | "ids", label: string) => (
    <button type="button" role="tab" aria-selected={mode === id} onClick={() => { setMode(id); if (id === "ids") setIdsText(value.join(", ")); }}
      className={cn("rounded-full px-4 py-1.5 text-sm font-medium transition-colors", mode === id ? "bg-primary text-primary-foreground" : "text-muted hover:text-foreground")}>{label}</button>
  );

  return (
    <div className="space-y-3">
      <div className="inline-flex rounded-full border border-border bg-background p-1" role="tablist">{tab("list", `Choose ${noun}s from a list`)}{tab("ids", "Enter IDs")}</div>

      {mode === "list" ? (
        <div className="overflow-hidden rounded-xl border border-border">
          <div className="flex items-center gap-2 border-b border-border p-2">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${noun}s`} aria-label={`Search ${noun}s`} className="input min-h-9 text-sm" />
            <button type="button" className="btn-outline btn-sm whitespace-nowrap" onClick={() => onChange(Array.from(new Set([...value, ...shown.map((o) => o.value)])))}>Select all</button>
            <button type="button" className="btn-sm btn whitespace-nowrap" onClick={() => onChange([])}>Clear</button>
          </div>
          <ul className="max-h-60 divide-y divide-border overflow-y-auto">
            {shown.length === 0 && <li className="p-4 text-center text-sm text-muted">No {noun}s found.</li>}
            {shown.map((o) => (
              <li key={o.value}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 transition-colors hover:bg-secondary/60">
                  <input type="checkbox" className="h-4 w-4 accent-[var(--primary)]" checked={value.includes(o.value)} onChange={() => toggle(o.value)} />
                  {o.image && <span className="relative h-9 w-9 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary"><ProductImage src={o.image} alt="" sizes="36px" /></span>}
                  <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{o.label}</span><span className="block text-xs text-muted">{o.value}</span></span>
                </label>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div>
          <textarea rows={3} value={idsText} onChange={(e) => { setIdsText(e.target.value); onChange(e.target.value.split(",").map((s) => s.trim()).filter(Boolean)); }}
            placeholder="prod-001, prod-002" aria-label="IDs" className="input py-3 font-mono text-xs" />
          <p className="mt-1.5 text-xs text-muted">Separate IDs with commas. You can copy them from the list view.</p>
        </div>
      )}

      <p className="text-xs text-muted"><b className="text-foreground">{value.length}</b> selected{unknown.length > 0 && <span className="text-amber-700"> · {unknown.length} ID{unknown.length > 1 ? "s" : ""} not found: {unknown.join(", ")}</span>}</p>
    </div>
  );
}
