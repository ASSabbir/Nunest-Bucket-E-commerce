import { storeConfig } from "./store";

export const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const seoDefaults = {
  title: `${storeConfig.name} | Premium socks, watches and shoes`,
  description: "Premium socks, watches, shoes and everyday accessories delivered across Bangladesh. Cash on delivery.",
  titleTemplate: `%s | ${storeConfig.name}`,
};
