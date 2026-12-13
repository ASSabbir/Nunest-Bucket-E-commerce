"use client";

// Safety net for any storefront page that fails unexpectedly: a calm message instead of a crash screen.
export default function StoreError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-page py-24 text-center">
      <h1 className="text-2xl font-extrabold">Something went wrong</h1>
      <p className="mx-auto mt-2 max-w-md text-muted">We couldn’t load this page just now. Please try again in a moment.</p>
      <button onClick={reset} className="btn-primary mt-6">Try again</button>
    </div>
  );
}