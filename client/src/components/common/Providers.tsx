"use client";
import { QueryClientProvider } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { Toaster } from "sonner";
import { makeQueryClient } from "@/services/query/query-client";

export function Providers({ children }: { children: React.ReactNode }) {
  const [client] = useState(makeQueryClient);

  // When the admin saves something in one tab, every other open tab refreshes its data immediately.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => { if (e.key?.startsWith("nunest:")) client.invalidateQueries(); };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, [client]);

  return (
    <QueryClientProvider client={client}>
      {children}
      <Toaster position="top-center" richColors closeButton />
    </QueryClientProvider>
  );
}