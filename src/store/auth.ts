import { create } from "zustand";
import { persist } from "zustand/middleware";
import { storageKey } from "@/lib/storage";

// Demo customer session: just an id. No passwords or tokens live in the browser.
interface AuthState { customerId: string | null; signIn: (id: string) => void; signOut: () => void }

export const useAuth = create<AuthState>()(
  persist(
    (set) => ({ customerId: null, signIn: (customerId) => set({ customerId }), signOut: () => set({ customerId: null }) }),
    { name: storageKey("session") },
  ),
);
