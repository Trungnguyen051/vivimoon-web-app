import type { NextConfig } from "next";
import { defaultLocale } from "./lib/i18n/config";
import { siteUrl } from "./lib/seo/site-url";

// A malformed `SITE_URL` stops the build here, by name.
siteUrl();

// The pictures and films the data names keep their file's name when the file changes, so their lifetime is short: for an hour the
// browser does not ask, and for a day after that it shows its copy at once and asks behind it. A changed file is
// old for that hour, then for one view at most. Pictures our own code names are imported instead, and keep for a year (#583).
const DATA_FILES = [{ key: "Cache-Control", value: "public, max-age=3600, stale-while-revalidate=86400" }];

const nextConfig: NextConfig = {
  images: {
    // A resized picture is made again after a day at the earliest, or later when its own answer asks for longer.
    minimumCacheTTL: 86_400,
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
