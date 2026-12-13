import Link from "next/link";
import { storeConfig } from "@/config/store";

export function Footer() {
  const { contact, social } = storeConfig;
  return (
    <footer className="mt-10 overflow-hidden bg-primary text-primary-foreground">
      <div className="container-page grid gap-12 pb-14 pt-20 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr]">
        <div>
          <p className="max-w-md font-heading text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">{storeConfig.tagline}</p>
          <p className="mt-5 max-w-sm text-sm text-primary-foreground/60">Socks first, plus watches, shoes and accessories. Pay on delivery anywhere in Bangladesh.</p>
        </div>
        <div>
          <h3 className="text-sm font-bold text-accent">Explore</h3>
          <ul className="mt-4 space-y-3 text-sm">
            {storeConfig.nav.map((l) => <li key={l.href}><Link href={l.href} className="link-underline text-primary-foreground/75 hover:text-primary-foreground">{l.label}</Link></li>)}
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-bold text-accent">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-primary-foreground/75">
            <li>{contact.email}</li><li>{contact.phone}</li><li>{contact.address}</li><li>{contact.hours}</li>
            <li className="flex gap-5 pt-2"><a href={social.facebook} className="link-underline">Facebook</a><a href={social.instagram} className="link-underline">Instagram</a></li>
          </ul>
        </div>
      </div>
      <p aria-hidden className="select-none whitespace-nowrap text-center font-heading font-extrabold leading-[0.8] tracking-tighter text-primary-foreground/[0.06]" style={{ fontSize: "clamp(4rem, 17vw, 17rem)" }}>Nunest Bucket</p>
      <div className="border-t border-white/10 py-5 text-center text-xs text-primary-foreground/50">
        © {new Date().getFullYear()} {storeConfig.name}. Cash on delivery only. Prices in BDT.
      </div>
    </footer>
  );
}
