// Shown instantly while an admin page loads.
export default function AdminLoading() {
  return (
    <div aria-busy="true" aria-label="Loading">
      <div className="skeleton h-9 w-56 rounded-lg" />
      <div className="skeleton mt-2 h-4 w-80 rounded" />
      <div className="mt-6 grid grid-cols-2 gap-3 md:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton h-24 rounded-2xl" />)}</div>
      <div className="skeleton mt-6 h-72 rounded-2xl" />
    </div>
  );
}
