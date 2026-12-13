"use client";
import { useEffect, useState } from "react";

/** False on the server and first render, true after mount. Use it before showing browser-stored values (cart count etc.). */
export function useHydrated() {
  const [hydrated, setHydrated] = useState(false);
  useEffect(() => setHydrated(true), []);
  return hydrated;
}
