"use client";
import { useState } from "react";
import { toast } from "sonner";
import { Reveal } from "@/components/common/Reveal";
import { apiClient, ApiError } from "@/services/api";

/** Email signup, saved by the backend. */
export function Newsletter() {
  const [email, setEmail] = useState("");
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) return toast.error("Enter a valid email address.");
    try { await apiClient.post("/newsletter", { email }); toast.success("You're subscribed."); setEmail(""); }
    catch (err) { toast.error(err instanceof ApiError ? err.message : "Could not subscribe. Please try again."); }
  };
  return (
    <section className="container-page section">
      <Reveal className="mx-auto max-w-2xl text-center">
        <h2 className="display text-[clamp(2rem,4.5vw,3.5rem)]">First to know about new drops</h2>
        <p className="mt-3 text-muted">One short email when something new arrives. No spam.</p>
        <form onSubmit={submit} className="mt-6 flex flex-col gap-2 sm:flex-row">
          <label htmlFor="newsletter" className="sr-only">Email address</label>
          <input id="newsletter" type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="input" />
          <button className="btn-primary">Subscribe</button>
        </form>
      </Reveal>
    </section>
  );
}