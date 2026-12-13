import { Plus } from "lucide-react";
import { deliveryZones } from "@/config/delivery";

const faqs = [
  { q: "How much does delivery cost?", a: `Delivery is ৳${deliveryZones.inside_dhaka.charge} inside Dhaka, ৳${deliveryZones.dhaka_suburban.charge} in Dhaka's suburbs and ৳${deliveryZones.outside_dhaka.charge} everywhere else in Bangladesh. Selected products qualify for free delivery on the whole order.` },
  { q: "How do I pay?", a: "Cash on delivery only. You pay the courier when your parcel arrives, so there is nothing to pay online." },
  { q: "How long does an order take?", a: "We pack and hand over orders within one working day. Delivery usually takes 1 to 3 days inside Dhaka and 3 to 5 days elsewhere." },
  { q: "Can I return or exchange something?", a: "Yes. If the size is wrong or the item is faulty, contact us within 7 days of delivery and we will arrange an exchange or refund." },
  { q: "How do I track my order?", a: "Open Track order, then enter your order number and the phone number you ordered with. The status updates as your parcel moves." },
  { q: "Do coupons work with free delivery?", a: "Yes. A coupon takes money off your products, and free delivery removes the delivery charge. They can apply to the same order." },
];

/** Question-and-answer accordion. Placeholder answers: edit them to match the client's real policies. */
export function Faq({ title = "Questions, answered" }: { title?: string }) {
  return (
    <section className="container-page section" aria-labelledby="faq-title">
      <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
        <h2 id="faq-title" className="display text-[clamp(2.2rem,5vw,4rem)]">{title}</h2>
        <div className="divide-y divide-border border-y border-border">
          {faqs.map((f) => (
            <details key={f.q} className="group py-5">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-6 text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {f.q}<span className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-border transition-transform duration-300 group-open:rotate-45 group-open:bg-primary group-open:text-primary-foreground"><Plus size={16} /></span>
              </summary>
              <p className="mt-3 max-w-2xl text-muted">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
