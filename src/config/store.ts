// Store-wide settings. Edit here (no admin settings screen in this phase).
export const storeConfig = {
  name: "Nunest Bucket",
  tagline: "Everyday essentials, made to last.",
  announcement: "Free delivery on selected socks. Cash on delivery across Bangladesh.",
  // Rotating top bar and the scrolling strip under the hero.
  announcements: ["Free delivery on selected socks", "Cash on delivery across Bangladesh", "Orders ship within one day", "Delivery from ৳70 inside Dhaka"],
  marquee: ["Premium socks", "Cash on delivery", "Free delivery offers", "Watches and shoes", "Fast dispatch", "Easy returns"],
  contact: {
    email: "hello@nunestbucket.com",      // placeholder: replace with the client's real details
    phone: "+880 1700-000000",
    address: "Dhaka, Bangladesh",
    hours: "Sat to Thu, 10am to 8pm",
  },
  social: { facebook: "https://facebook.com", instagram: "https://instagram.com" },
  nav: [
    { label: "Shop", href: "/shop" },
    { label: "Categories", href: "/categories" },
    { label: "Track order", href: "/track-order" },
    { label: "About", href: "/about" },
    { label: "Contact", href: "/contact" },
  ],
  trust: [
    { title: "Cash on delivery", text: "Pay the courier when your parcel arrives." },
    { title: "Fast dispatch", text: "Orders are packed and shipped within a day." },
    { title: "Easy returns", text: "Wrong size? Tell us within 7 days." },
    { title: "Real support", text: "Talk to a person, not a script." },
  ],
  // Demo-only admin login. NOT real security (see README).
  // Set quickLogin to false (or delete the button in admin/login/page.tsx) before launch.
  adminDemo: { email: "admin@nunestbucket.com", password: "admin123", quickLogin: true },
};
