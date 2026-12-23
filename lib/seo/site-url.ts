/**
 * The site's public address from `SITE_URL`, as an origin with no trailing slash; `undefined` while it is empty.
 * A value that is set and is not an absolute http(s) address throws. `next.config.ts` calls this, so the build fails on one.
 * No `@/` import here: `next.config.ts` cannot resolve it.
 */
export function siteUrl(): string | undefined {
  const value = process.env.SITE_URL?.trim();
  if (!value) return undefined;
  if (!/^https?:\/\//i.test(value) || !URL.canParse(value)) {
    throw new Error(`SITE_URL must be an absolute http(s) address such as https://example.com, not "${value}"`);
  }
  return new URL(value).origin;
}
