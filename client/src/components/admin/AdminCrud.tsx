"use client";
import { Eye, Pencil, Plus, Search, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { ProductImage } from "@/components/common/ProductImage";
import { RichText } from "@/components/common/RichText";
import { Modal } from "@/components/ui/Modal";
import { useCrud } from "@/hooks/useCrud";
import { parseList } from "@/lib/parsers";
import { PageHeader } from "./AdminShell";
import { ImageInput, ImagesInput, PickerInput, RichTextEditor, SpecsInput, Toggle, VariantsInput, type PickerOption } from "./Inputs";

export type FieldType = "text" | "number" | "textarea" | "richtext" | "checkbox" | "select" | "date" | "list" | "image" | "images" | "variants" | "specs" | "picker";
export interface Field {
  name: string; label: string; type: FieldType; options?: { value: string; label: string; image?: string }[];
  hint?: string; required?: boolean; wide?: boolean;
  section?: string;  // starts a new titled group in the form
  noun?: string;     // for pickers: "product", "category"...
}
export interface Column<T> { header: string; cell: (row: T) => React.ReactNode }

// Read/write nested values like "restrictions.categoryIds".
const getPath = (o: any, path: string) => path.split(".").reduce((a, k) => a?.[k], o);
function setPath(o: any, path: string, value: unknown) {
  const keys = path.split(".");
  const last = keys.pop()!;
  keys.reduce((a, k) => (a[k] ??= {}), o)[last] = value;
}

const arrayTypes: FieldType[] = ["images", "variants", "specs", "picker"];

/** Row -> editable form values. */
function toForm(row: any, fields: Field[]) {
  const form: Record<string, any> = {};
  for (const f of fields) {
    const v = getPath(row, f.name);
    form[f.name] =
      f.type === "list" ? (v ?? []).join(", ")
      : arrayTypes.includes(f.type) ? structuredClone(v ?? [])
      : f.type === "checkbox" ? Boolean(v)
      : v ?? "";
  }
  return form;
}

/** Form values -> typed row. Keeps any fields the form does not show. */
function fromForm(row: any, form: Record<string, any>, fields: Field[]) {
  const next = structuredClone(row);
  for (const f of fields) {
    const v = form[f.name];
    setPath(next, f.name,
      f.type === "number" ? (v === "" ? undefined : Number(v))
      : f.type === "list" ? parseList(v)
      : f.type === "variants" ? (v as any[]).filter((g) => g.name?.trim() && g.options?.length)
      : f.type === "specs" ? (v as any[]).filter((s) => s.label?.trim() && s.value?.trim())
      : v);
  }
  return next;
}

const PAGE_SIZE = 10;
const wideTypes: FieldType[] = ["textarea", "richtext", "variants", "specs", "list", "image", "images", "picker"];

/** Read-only view of one record, built from the same field list as the form. */
function Details<T>({ row, fields }: { row: T; fields: Field[] }) {
  return (
    <dl className="space-y-5">
      {fields.map((f) => {
        const v = getPath(row, f.name);
        const empty = v === undefined || v === null || v === "" || (Array.isArray(v) && v.length === 0);
        return (
          <div key={f.name} className="grid gap-1 border-b border-border pb-4 last:border-0 sm:grid-cols-[170px_1fr] sm:gap-4">
            <dt className="text-sm font-medium text-muted">{f.label}</dt>
            <dd className="min-w-0 text-sm">
              {empty && f.type !== "checkbox" ? <span className="text-muted">Not set</span>
                : f.type === "richtext" ? <RichText html={v} />
                : f.type === "checkbox" ? (v ? "Yes" : "No")
                : f.type === "image" ? <div className="relative h-28 w-40 overflow-hidden rounded-xl border border-border bg-secondary"><ProductImage src={v} alt="" sizes="160px" /></div>
                : f.type === "images" ? <div className="flex flex-wrap gap-2">{(v as string[]).map((s, i) => <div key={i} className="relative h-20 w-20 overflow-hidden rounded-xl border border-border bg-secondary"><ProductImage src={s} alt="" sizes="80px" /></div>)}</div>
                : f.type === "variants" ? <ul className="space-y-1">{(v as any[]).map((g, i) => <li key={i}><b>{g.name}:</b> {g.options.join(", ")}</li>)}</ul>
                : f.type === "specs" ? <ul className="space-y-1">{(v as any[]).map((s, i) => <li key={i}><b>{s.label}:</b> {s.value}</li>)}</ul>
                : f.type === "picker" ? <div className="flex flex-wrap gap-1.5">{(v as string[]).map((id) => <span key={id} className="chip">{f.options?.find((o) => o.value === id)?.label ?? id}</span>)}</div>
                : f.type === "list" ? (v as string[]).join(", ")
                : f.type === "select" ? f.options?.find((o) => o.value === v)?.label ?? String(v)
                : String(v)}
            </dd>
          </div>
        );
      })}
    </dl>
  );
}

/**
 * A reusable admin screen: searchable table + add/edit form + details view + delete confirmation.
 * Each module (products, coupons...) only describes its columns and fields.
 */
export function AdminCrud<T extends { id: string }>({ title, noun, text, queryKey, service, columns, fields, blank, beforeSave }: {
  title: string; noun: string; text?: string; queryKey: readonly string[];
  service: { list: () => Promise<T[]>; save: (item: T) => Promise<unknown>; remove: (id: string) => Promise<unknown> };
  columns: Column<T>[]; fields: Field[]; blank: () => T; beforeSave?: (row: T) => T;
}) {
  const { list, save, remove } = useCrud<T>(queryKey, service, noun);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<T | null>(null);
  const [form, setForm] = useState<Record<string, any>>({});
  const [deleting, setDeleting] = useState<T | null>(null);
  const [viewing, setViewing] = useState<T | null>(null);

  const rows = useMemo(() => (list.data ?? []).filter((r) => JSON.stringify(r).toLowerCase().includes(query.toLowerCase())), [list.data, query]);
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const isNew = !list.data?.some((r) => r.id === editing?.id);
  const set = (name: string, value: unknown) => setForm((f) => ({ ...f, [name]: value }));

  const open = (row: T) => { setViewing(null); setEditing(row); setForm(toForm(row, fields)); };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const missing = fields.find((f) => f.required && !String(form[f.name] ?? "").trim());
    if (missing) return toast.error(`${missing.label} is required.`);
    let row = fromForm(editing, form, fields) as T;
    if (beforeSave) row = beforeSave(row);
    save.mutate(row, { onSuccess: () => setEditing(null) });
  };

  const renderField = (f: Field) => {
    const id = `f-${f.name}`;
    const value = form[f.name];
    if (f.type === "checkbox") return <Toggle checked={Boolean(value)} onChange={(v) => set(f.name, v)} label={f.label} hint={f.hint} />;
    return (
      <>
        <label htmlFor={id} className="label">{f.label}{f.required && <span className="text-danger"> *</span>}</label>
        {f.type === "image" ? <ImageInput value={value} onChange={(v) => set(f.name, v)} />
          : f.type === "images" ? <ImagesInput value={value} onChange={(v) => set(f.name, v)} />
          : f.type === "variants" ? <VariantsInput value={value} onChange={(v) => set(f.name, v)} />
          : f.type === "specs" ? <SpecsInput value={value} onChange={(v) => set(f.name, v)} />
          : f.type === "richtext" ? <RichTextEditor value={value} onChange={(v) => set(f.name, v)} />
          : f.type === "picker" ? <PickerInput options={(f.options ?? []) as PickerOption[]} value={value} onChange={(v) => set(f.name, v)} noun={f.noun ?? "item"} />
          : f.type === "textarea" ? <textarea id={id} rows={4} className="input py-3" value={value} onChange={(e) => set(f.name, e.target.value)} />
          : f.type === "select" ? (
            <select id={id} className="input" value={value} onChange={(e) => set(f.name, e.target.value)}>{f.options?.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select>
          ) : <input id={id} className="input" type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"} min={f.type === "number" ? 0 : undefined} value={value} onChange={(e) => set(f.name, e.target.value)} />}
        {f.hint && !["image", "images", "picker"].includes(f.type) && <p className="mt-1.5 text-xs text-muted">{f.hint}</p>}
      </>
    );
  };

  // Section headings are their own full-width row, so fields in the same row always line up.
  const formItems: React.ReactNode[] = [];
  let lastSection = "";
  fields.forEach((f) => {
    if (f.section && f.section !== lastSection) {
      lastSection = f.section;
      formItems.push(<h3 key={`h-${f.section}`} className="col-span-full border-b border-border pb-2 pt-3 text-xs font-bold uppercase tracking-wide text-muted first:pt-0">{f.section}</h3>);
    }
    formItems.push(<div key={f.name} className={f.wide || wideTypes.includes(f.type) ? "sm:col-span-2" : ""}>{renderField(f)}</div>);
  });

  return (
    <>
      <PageHeader title={title} text={text} action={<button className="btn-primary" onClick={() => open(blank())}><Plus size={16} /> Add {noun}</button>} />

      <div className="card overflow-hidden">
        <div className="relative border-b border-border p-3">
          <Search size={16} className="pointer-events-none absolute left-6 top-1/2 -translate-y-1/2 text-muted" />
          <input value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} placeholder={`Search ${title.toLowerCase()}`} aria-label="Search" className="input max-w-sm pl-10" />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-secondary text-xs text-muted"><tr>
              {columns.map((c) => <th key={c.header} className="px-4 py-3 font-semibold">{c.header}</th>)}<th className="px-4 py-3 text-right">Actions</th>
            </tr></thead>
            <tbody className="divide-y divide-border">
              {list.isLoading && <tr><td className="px-4 py-10 text-center text-muted" colSpan={columns.length + 1}>Loading…</td></tr>}
              {!list.isLoading && pageRows.length === 0 && <tr><td className="px-4 py-10 text-center text-muted" colSpan={columns.length + 1}>Nothing here yet. Use “Add {noun}” to create one.</td></tr>}
              {pageRows.map((row) => (
                <tr key={row.id} className="transition-colors hover:bg-secondary/50">
                  {columns.map((c) => <td key={c.header} className="px-4 py-3 align-middle">{c.cell(row)}</td>)}
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <button onClick={() => setViewing(row)} aria-label={`View ${noun} details`} title="View details" className="rounded-lg p-2 hover:bg-secondary"><Eye size={16} /></button>
                    <button onClick={() => open(row)} aria-label="Edit" title="Edit" className="rounded-lg p-2 hover:bg-secondary"><Pencil size={16} /></button>
                    <button onClick={() => setDeleting(row)} aria-label="Delete" title="Delete" className="rounded-lg p-2 text-danger hover:bg-danger/10"><Trash2 size={16} /></button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {pages > 1 && (
          <div className="flex items-center justify-between border-t border-border p-3 text-sm">
            <span className="text-muted">Page {page} of {pages} · {rows.length} {rows.length === 1 ? noun : `${noun}s`}</span>
            <div className="flex gap-2"><button className="btn-outline btn-sm" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</button>
              <button className="btn-outline btn-sm" disabled={page === pages} onClick={() => setPage(page + 1)}>Next</button></div>
          </div>
        )}
      </div>

      {/* Details (read-only) */}
      <Modal open={Boolean(viewing)} onClose={() => setViewing(null)} title={`${noun[0].toUpperCase()}${noun.slice(1)} details`} wide>
        {viewing && (
          <>
            <Details row={viewing} fields={fields} />
            <div className="mt-6 flex justify-end gap-3 border-t border-border pt-4">
              <button className="btn-outline" onClick={() => setViewing(null)}>Close</button>
              <button className="btn-primary" onClick={() => open(viewing)}><Pencil size={14} /> Edit {noun}</button>
            </div>
          </>
        )}
      </Modal>

      {/* Add / edit form */}
      <Modal open={Boolean(editing)} onClose={() => setEditing(null)} title={`${isNew ? "Add" : "Edit"} ${noun}`} wide>
        <form onSubmit={submit} noValidate>
          <div className="grid items-start gap-x-5 gap-y-5 sm:grid-cols-2">{formItems}</div>
          <div className="sticky bottom-0 -mx-5 mt-8 flex justify-end gap-3 border-t border-border bg-background px-5 pt-4 sm:-mx-7 sm:px-7">
            <button type="button" className="btn-outline" onClick={() => setEditing(null)}>Cancel</button>
            <button className="btn-primary" disabled={save.isPending}>{save.isPending ? "Saving…" : `Save ${noun}`}</button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <Modal open={Boolean(deleting)} onClose={() => setDeleting(null)} title={`Delete this ${noun}?`}>
        <p className="text-sm text-muted">This can’t be undone (except by resetting demo data).</p>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-outline" onClick={() => setDeleting(null)}>Keep it</button>
          <button className="btn bg-danger text-white hover:brightness-95" onClick={() => { remove.mutate(deleting!.id); setDeleting(null); }}>Delete {noun}</button>
        </div>
      </Modal>
    </>
  );
}

export const Thumb = ({ src, alt }: { src: string; alt: string }) => (
  <div className="relative h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-border bg-secondary"><ProductImage src={src} alt={alt} sizes="48px" /></div>
);
export const StatusDot = ({ on, yes = "Active", no = "Inactive" }: { on: boolean; yes?: string; no?: string }) => (
  <span className={`chip ${on ? "bg-emerald-100 text-emerald-700" : "bg-secondary text-muted"}`}>{on ? yes : no}</span>
);
