"use client";

// Last-resort screen if even the page frame fails to load.
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "system-ui, sans-serif", textAlign: "center", padding: "6rem 1rem" }}>
        <h1>We’ll be right back</h1>
        <p>Something went wrong on our side. Please try again in a moment.</p>
        <button onClick={reset} style={{ marginTop: "1rem", padding: "0.75rem 1.5rem", borderRadius: 999, border: 0, background: "#111", color: "#fff" }}>Try again</button>
      </body>
    </html>
  );
}