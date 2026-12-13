"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { contactSchema, type ContactForm as ContactValues } from "@/lib/validation";
import { apiClient, ApiError } from "@/services/api";

/** Sends the message to the backend (it is saved for the shop team to read in the admin panel). */
export function ContactForm() {
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });
  const send = async (v: ContactValues) => {
    try { await apiClient.post("/contact", v); toast.success("Thanks! Your message was sent."); reset(); }
    catch (e) { toast.error(e instanceof ApiError ? e.message : "Could not send your message. Please try again."); }
  };
  return (
    <form onSubmit={handleSubmit(send)} className="space-y-4" noValidate>
      <div><label className="label" htmlFor="cname">Name</label><input id="cname" className="input" {...register("name")} />{errors.name && <p className="field-error">{errors.name.message}</p>}</div>
      <div><label className="label" htmlFor="cemail">Email</label><input id="cemail" type="email" className="input" {...register("email")} />{errors.email && <p className="field-error">{errors.email.message}</p>}</div>
      <div><label className="label" htmlFor="cmsg">Message</label><textarea id="cmsg" rows={5} className="input py-3" {...register("message")} />{errors.message && <p className="field-error">{errors.message.message}</p>}</div>
      <button className="btn-primary" disabled={isSubmitting}>{isSubmitting ? "Sending…" : "Send message"}</button>
    </form>
  );
}