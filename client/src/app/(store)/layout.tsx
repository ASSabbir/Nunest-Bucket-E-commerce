import { DataWarmup } from "@/components/common/DataWarmup";
import { MetaPixel } from "@/components/common/MetaPixel";
import { AnnouncementBar } from "@/components/storefront/AnnouncementBar";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";
import { safe } from "@/lib/safe";
import { announcementsService } from "@/services/modules/announcements.service";
// Refresh this page from the backend at most once a minute (and never freeze an empty page at build time).
export const revalidate = 60;
const STORE_ROUTES = ["/shop", "/categories", "/cart", "/checkout", "/track-order", "/account", "/about", "/contact"];

// Storefront shell. Admin has its own layout, so no admin code ever loads here.
// If the backend is offline the shell still opens (just without the announcement bar text).
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const announcements = (await safe(announcementsService.listActive())) ?? [];
  return (
    <>
      <AnnouncementBar initial={announcements} />
      <Header />
      <main id="main">{children}</main>
      <Footer />
      <CartDrawer />
      <MetaPixel />
      <DataWarmup scope="store" routes={STORE_ROUTES} />
    </>
  );
}