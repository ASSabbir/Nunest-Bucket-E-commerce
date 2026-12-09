import { Banknote, Headset, PackageCheck, RefreshCw } from "lucide-react";
import { Reveal } from "@/components/common/Reveal";
import { storeConfig } from "@/config/store";

const icons = [Banknote, PackageCheck, RefreshCw, Headset];

export function TrustStrip() {
  return (
    <section className="border-y border-border">
      <Reveal stagger className="container-page grid gap-8 py-14 sm:grid-cols-2 lg:grid-cols-4">
        {storeConfig.trust.map((t, i) => {
          const Icon = icons[i];
          return (
            <div key={t.title} className="flex gap-4">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-secondary text-accent transition-colors duration-500 hover:bg-primary"><Icon size={22} /></span>
              <div><h3 className="text-base font-bold">{t.title}</h3><p className="mt-1 text-sm text-muted">{t.text}</p></div>
            </div>
          );
        })}
      </Reveal>
    </section>
  );
}
