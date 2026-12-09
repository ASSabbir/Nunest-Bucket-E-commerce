import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { CountUp } from "@/components/common/CountUp";
import { Reveal } from "@/components/common/Reveal";
import { Faq } from "@/components/storefront/Faq";
import { deliveryZones } from "@/config/delivery";
import { storeConfig } from "@/config/store";

export const metadata: Metadata = { title: "About us", description: "Why Nunest Bucket exists, how we choose what we sell and how we deliver.", alternates: { canonical: "/about" } };

// NOTE: the copy below is placeholder text. Replace it with the client's real story, numbers and policies.
const values = [
  { title: "Honest materials", text: "We check what a product is made of before we list it, and we say so on the page." },
  { title: "Made to be worn", text: "Comfort and fit first. Everything is tested by real people doing ordinary days." },
  { title: "Fair prices", text: "No inflated list prices. The price you see is the price you pay, plus a clear delivery fee." },
  { title: "Pay on arrival", text: "Cash on delivery means you only pay once the parcel is in your hands." },
];
const steps = [
  { n: "01", title: "Choose", text: "We pick a small range of products instead of thousands, so each one has to earn its place." },
  { n: "02", title: "Test", text: "Samples are worn, washed and checked for fit and finish before they reach the shop." },
  { n: "03", title: "Pack", text: "Orders are packed carefully and handed to the courier within one working day." },
  { n: "04", title: "Deliver", text: "We deliver to all 64 districts. You can follow your parcel from the Track order page." },
];

export default function AboutPage() {
  return (
    <>
      <section className="bg-secondary">
        <div className="container-page py-16 sm:py-28">
          <p className="mb-5 text-sm text-muted">Home / About</p>
          <h1 className="display max-w-5xl text-[clamp(2.75rem,8vw,7rem)]">Everyday things, done properly.</h1>
          <p className="mt-8 max-w-2xl text-xl text-foreground/65">{storeConfig.name} started with a simple idea: the small things you wear every day should be good. We begin with socks, and hold everything else to the same standard.</p>
        </div>
      </section>

      <section className="container-page section grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <Reveal><h2 className="display text-[clamp(2rem,4.5vw,3.5rem)]">Our story</h2></Reveal>
        <Reveal className="space-y-6 text-lg text-muted">
          <p>Most people only notice socks when they are wrong: too thin, too tight, or sagging by lunchtime. We wanted a shop where the basics were simply right.</p>
          <p>That is how {storeConfig.name} began: a short list of well-made socks, sold at fair prices, delivered to your door. As customers asked for more, we added watches, shoes and a few accessories, with the same rule for every product.</p>
          <p>We are a small team, so you will often be talking to the same people who packed your order. That is on purpose.</p>
        </Reveal>
      </section>

      <section className="bg-primary text-primary-foreground">
        <Reveal stagger className="container-page grid gap-10 py-16 sm:grid-cols-3">
          {[{ v: 64, s: "", l: "districts we deliver to" }, { v: 3, s: "", l: "delivery zones, clear fees" }, { v: 70, s: "", l: "taka: delivery inside Dhaka, from", p: "৳" }].map((s) => (
            <div key={s.l}><CountUp to={s.v} prefix={s.p} className="font-heading text-6xl font-extrabold tracking-tighter text-accent sm:text-7xl" /><p className="mt-2 text-sm text-primary-foreground/60">{s.l}</p></div>
          ))}
        </Reveal>
      </section>

      <section className="container-page section">
        <Reveal><h2 className="display text-[clamp(2rem,4.5vw,3.5rem)]">What we stand for</h2></Reveal>
        <Reveal stagger className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {values.map((v) => (
            <div key={v.title} className="card group p-7 transition-all duration-500 hover:-translate-y-1 hover:border-accent hover:shadow-xl">
              <span className="block h-1 w-10 rounded-full bg-accent transition-all duration-500 group-hover:w-16" />
              <h3 className="mt-6 text-xl font-bold">{v.title}</h3><p className="mt-2 text-sm text-muted">{v.text}</p>
            </div>
          ))}
        </Reveal>
      </section>

      <section className="bg-secondary">
        <div className="container-page section">
          <Reveal><h2 className="display text-[clamp(2rem,4.5vw,3.5rem)]">How an order works</h2></Reveal>
          <Reveal stagger className="mt-12 grid gap-8 md:grid-cols-4">
            {steps.map((s) => (<div key={s.n} className="border-t-2 border-foreground pt-5"><p className="font-heading text-sm font-bold text-accent">{s.n}</p><h3 className="mt-3 text-2xl font-bold">{s.title}</h3><p className="mt-2 text-sm text-muted">{s.text}</p></div>))}
          </Reveal>
        </div>
      </section>

      <section className="container-page section grid gap-12 lg:grid-cols-[1fr_1.2fr]">
        <Reveal><h2 className="display text-[clamp(2rem,4.5vw,3.5rem)]">Delivery and payment</h2><p className="mt-5 max-w-sm text-muted">Cash on delivery is the only payment method. You pay the courier when you receive your order.</p></Reveal>
        <Reveal>
          <div className="divide-y divide-border rounded-2xl border border-border">
            {Object.values(deliveryZones).map((z) => (<div key={z.label} className="flex items-center justify-between p-5"><span className="font-semibold">{z.label}</span><span className="font-heading text-2xl font-extrabold">৳{z.charge}</span></div>))}
            <div className="p-5 text-sm text-muted">Orders containing a free-delivery product ship free. Look for the offer on product pages.</div>
          </div>
        </Reveal>
      </section>

      <Faq />

      <section className="container-page pb-24">
        <Reveal><div className="flex flex-col items-start justify-between gap-6 rounded-[2rem] bg-primary p-10 text-primary-foreground sm:flex-row sm:items-center sm:p-14">
          <h2 className="display text-[clamp(2rem,4vw,3.25rem)]">Ready to feel the difference?</h2>
          <Link href="/shop" className="btn-accent group px-9">Shop the collection<ArrowRight size={16} className="transition-transform duration-300 group-hover:translate-x-1" /></Link>
        </div></Reveal>
      </section>
    </>
  );
}
