import { DataWarmup } from "@/components/common/DataWarmup";
import { MetaPixel } from "@/components/common/MetaPixel";
import { AnnouncementBar } from "@/components/storefront/AnnouncementBar";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { Footer } from "@/components/storefront/Footer";
import { Header } from "@/components/storefront/Header";
import { announcementsService } from "@/services/modules/announcements.service";

const STORE_ROUTES = ["/shop", "/categories", "/cart", "/checkout", "/track-order", "/account", "/about", "/contact"];

// Storefront shell. Admin has its own layout, so no admin code ever loads here.
export default async function StoreLayout({ children }: { children: React.ReactNode }) {
  const announcements = await announcementsService.listActive();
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
