import { ProductGridSkeleton } from "@/components/ui/States";

// Shown instantly while a storefront page loads, so navigation never feels stuck.
export default function StoreLoading() {
  return (
    <div className="container-page py-14" aria-busy="true" aria-label="Loading">
      <div className="skeleton h-12 w-2/3 max-w-xl rounded-xl" />
      <div className="skeleton mt-4 h-5 w-1/2 max-w-md rounded" />
      <div className="mt-12"><ProductGridSkeleton count={8} /></div>
    </div>
  );
}
