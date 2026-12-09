"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { storeConfig } from "@/config/store";

/** Demo admin login. The cookie only satisfies the demo route guard; it is NOT real security. */
export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  const signIn = () => {
    document.cookie = "nb_admin=1; path=/; max-age=28800; samesite=lax";
    router.replace("/admin");
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const demo = storeConfig.adminDemo;
    if (email.trim().toLowerCase() !== demo.email || password !== demo.password) return setError("Email or password is incorrect.");
    signIn();
  };

  return (
    <div className="grid min-h-screen place-items-center bg-secondary px-4">
      <form onSubmit={submit} className="card w-full max-w-sm space-y-4 p-7 shadow-sm" noValidate>
        <div><h1 className="text-2xl font-extrabold">Admin sign in</h1><p className="mt-1 text-sm text-muted">Sign in to manage your store.</p></div>
        <div><label className="label" htmlFor="email">Email</label><input id="email" type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} autoFocus /></div>
        <div><label className="label" htmlFor="password">Password</label><input id="password" type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} /></div>
        {error && <p className="field-error" role="alert">{error}</p>}
        <button className="btn-primary w-full">Sign in</button>

        {/* DEMO ONLY: one-click sign in. Remove this block (and quickLogin in config/store.ts) before launch. */}
        {storeConfig.adminDemo.quickLogin && (
          <>
            <div className="flex items-center gap-3 text-xs text-muted"><span className="h-px flex-1 bg-border" />demo<span className="h-px flex-1 bg-border" /></div>
            <button type="button" onClick={signIn} className="btn-accent w-full">Quick demo login</button>
          </>
        )}
      </form>
    </div>
  );
}
