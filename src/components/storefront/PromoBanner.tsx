"use client";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Reveal } from "@/components/common/Reveal";
import { useCampaigns } from "@/hooks/useCatalog";
import { isWithin } from "@/lib/pricing";
import type { Campaign } from "@/types";

/** Campaign banner. Shows the live free-delivery campaign title when one is active. */
export function PromoBanner({ initial }: { initial: Campaign[] }) {
  const { data: campaigns = [] } = useCampaigns(initial);
  const live = campaigns.find((c) => c.active && isWithin(c.startDate, c.endDate));

  return (
    <section className="container-page section">
      <Reveal>
        <div className="group relative overflow-hidden rounded-[2rem] bg-primary p-8 text-primary-foreground sm:p-14">
          <div aria-hidden className="absolute -right-20 -top-24 h-80 w-80 rounded-full bg-accent/30 blur-[90px] transition-transform duration-1000 group-hover:scale-125" />
          <div className="relative grid gap-8 md:grid-cols-[1fr_auto] md:items-end">
            <div>
              <h2 className="display max-w-2xl text-[clamp(2.2rem,5.5vw,4.8rem)]">{live ? live.title : "Socks that earn their place in your drawer."}</h2>
              <p className="mt-5 max-w-lg text-primary-foreground/65">{live ? "Add a qualifying pair and the delivery charge for your whole order is on us." : "Soft cotton, a cuff that stays up and prices that make sense."}</p>
            </div>
            <Link href={live ? "/shop?freeDelivery=1" : "/category/socks"} className="btn-accent group/b px-9">{live ? "Shop the offer" : "Shop socks"}<ArrowRight size={16} className="transition-transform duration-300 group-hover/b:translate-x-1" /></Link>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
