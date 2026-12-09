"use client";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { contactSchema, type ContactForm as ContactValues } from "@/lib/validation";

/** UI only: the message is not sent anywhere until a backend exists. */
export function ContactForm() {
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactValues>({ resolver: zodResolver(contactSchema) });
  return (
    <form onSubmit={handleSubmit(() => { toast.success("Thanks! Your message was received (demo)."); reset(); })} className="space-y-4" noValidate>
      <div><label className="label" htmlFor="cname">Name</label><input id="cname" className="input" {...register("name")} />{errors.name && <p className="field-error">{errors.name.message}</p>}</div>
      <div><label className="label" htmlFor="cemail">Email</label><input id="cemail" type="email" className="input" {...register("email")} />{errors.email && <p className="field-error">{errors.email.message}</p>}</div>
      <div><label className="label" htmlFor="cmsg">Message</label><textarea id="cmsg" rows={5} className="input py-3" {...register("message")} />{errors.message && <p className="field-error">{errors.message.message}</p>}</div>
      <button className="btn-primary">Send message</button>
    </form>
  );
}
