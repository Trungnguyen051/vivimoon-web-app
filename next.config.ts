import type { NextConfig } from "next";
import { defaultLocale } from "./lib/i18n/config";
import { siteUrl } from "./lib/seo/site-url";

// A malformed `SITE_URL` stops the build here, by name.
siteUrl();

const nextConfig: NextConfig = {
  // Every route is under a language, so a missing file's address (`/x.png`, which the proxy lets through) matches none and has no
  // layout for a 404. It is answered as `/vi/x.png` is: our own 404, status 404, the address unchanged (spec #526).
  async rewrites() {
    return { beforeFiles: [], afterFiles: [], fallback: [{ source: "/:path*", destination: `/${defaultLocale}/:path*` }] };
  },
};

export default nextConfig;
