import type { NextConfig } from "next";
import { defaultLocale } from "./lib/i18n/config";
import { siteUrl } from "./lib/seo/site-url";

// A malformed `SITE_URL` stops the build here, by name.
siteUrl();

// The pictures and films the data names keep their name when the file changes, and nothing can call a kept copy back, so their
// lifetime is short: a changed file is old for an hour, then for one view at most, as the browser shows its copy and asks behind it.
// Pictures our own code names are imported instead, and keep for a year (#583).
const HOUR = 3600;
const DATA_FILES = [{ key: "Cache-Control", value: `public, max-age=${HOUR}, stale-while-revalidate=86400` }];

const nextConfig: NextConfig = {
  images: {
    // The larger of this and the picture's own lifetime counts, so more than an hour here would keep a changed picture old for longer.
    minimumCacheTTL: HOUR,
  },
  async headers() {
    return ["images", "videos"].map((folder) => ({ source: `/${folder}/:path*`, headers: DATA_FILES }));
  },
  // Every route is under a language, so a missing file's address (`/x.png`, which the proxy lets through) matches none and has no
  // layout for a 404. It is answered as `/vi/x.png` is: our own 404, status 404, the address unchanged (spec #526).
  async rewrites() {
    return { beforeFiles: [], afterFiles: [], fallback: [{ source: "/:path*", destination: `/${defaultLocale}/:path*` }] };
  },
};

export default nextConfig;
