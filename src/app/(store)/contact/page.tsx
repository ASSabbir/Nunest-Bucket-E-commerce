import { Clock, Mail, MapPin, MessageCircle, PackageSearch, Phone, Truck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { ContactForm } from "@/components/storefront/ContactForm";
import { Faq } from "@/components/storefront/Faq";
import { storeConfig } from "@/config/store";

export const metadata: Metadata = { title: "Contact us", description: "Questions about an order or a product? Get in touch.", alternates: { canonical: "/contact" } };

export default function ContactPage() {
  const { contact, social } = storeConfig;
  const cards = [
    { icon: Mail, label: "Email", value: contact.email, note: "We reply within one working day" },
    { icon: Phone, label: "Phone", value: contact.phone, note: contact.hours },
    { icon: MapPin, label: "Address", value: contact.address, note: "Online store, shipping nationwide" },
    { icon: Clock, label: "Hours", value: contact.hours, note: "Closed on public holidays" },
  ];
  return (
    <>
      <section className="bg-secondary">
        <div className="container-page py-16 sm:py-24">
          <p className="mb-5 text-sm text-muted">Home / Contact</p>
          <h1 className="display max-w-4xl text-[clamp(2.75rem,8vw,6.5rem)]">Talk to a real person.</h1>
          <p className="mt-7 max-w-xl text-lg text-foreground/65">Questions about an order, a size or a delivery? Send us a message and we will get back to you.</p>
        </div>
      </section>

      <section className="container-page section">
        <Reveal stagger className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map(({ icon: Icon, label, value, note }) => (
            <div key={label} className="card group p-6 transition-all duration-500 hover:-translate-y-1 hover:border-accent hover:shadow-xl">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-secondary text-accent transition-colors duration-500 group-hover:bg-primary"><Icon size={20} /></span>
              <p className="mt-5 text-sm text-muted">{label}</p><p className="mt-1 font-semibold">{value}</p><p className="mt-2 text-xs text-muted">{note}</p>
            </div>
          ))}
        </Reveal>

        <div className="mt-16 grid gap-14 lg:grid-cols-[1.1fr_0.9fr]">
          <Reveal>
            <h2 className="display mb-8 text-[clamp(2rem,4vw,3rem)]">Send a message</h2>
            <ContactForm />
          </Reveal>
          <Reveal className="space-y-4">
            <h2 className="display mb-8 text-[clamp(2rem,4vw,3rem)]">Quick answers</h2>
            {[
              { icon: PackageSearch, title: "Where is my order?", text: "Track it with your order number and phone.", href: "/track-order", cta: "Track order" },
              { icon: Truck, title: "Delivery and fees", text: "From ৳70 inside Dhaka. Free on selected items.", href: "/about", cta: "See delivery info" },
              { icon: MessageCircle, title: "Message us on social", text: "We also reply on Facebook and Instagram.", href: social.facebook, cta: "Open Facebook" },
            ].map(({ icon: Icon, title, text, href, cta }) => (
              <Link key={title} href={href} className="card group flex items-center gap-5 p-5 transition-all duration-500 hover:-translate-y-0.5 hover:border-foreground">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-secondary"><Icon size={20} /></span>
                <span className="flex-1"><span className="block font-semibold">{title}</span><span className="block text-sm text-muted">{text}</span></span>
                <span className="link-underline hidden text-sm font-medium sm:block">{cta}</span>
              </Link>
            ))}
          </Reveal>
        </div>
      </section>

      <Faq title="Before you write" />
    </>
  );
}
