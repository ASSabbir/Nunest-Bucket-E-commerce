/** Friendly message shown when the shop's data could not be loaded (server busy or offline). */
export function StoreNotice({ full = false }: { full?: boolean }) {
  return (
    <div className={full ? "container-page py-24 text-center" : "container-page pt-6"}>
      <div role="status" className={full ? "mx-auto max-w-md" : "rounded-lg bg-secondary px-4 py-3 text-sm"}>
        {full && <h1 className="text-2xl font-extrabold">We’ll be right back</h1>}
        <p className={full ? "mt-2 text-muted" : ""}>
          We’re having trouble loading the shop right now. Please wait a moment and <a href="" className="underline">refresh the page</a>.
        </p>
      </div>
    </div>
  );
}