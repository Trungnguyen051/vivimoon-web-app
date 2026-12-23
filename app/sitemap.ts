import type { MetadataRoute } from 'next';
import { catalog } from '@/lib/api/resources/catalog';
import { editorial } from '@/lib/api/resources/editorial';
import { support } from '@/lib/api/resources/support';
import { policyNameSchema } from '@/lib/api/schemas/support';
import { locales } from '@/lib/i18n/config';
import { canonicalUrl } from '@/lib/seo/page-metadata';
import { siteUrl } from '@/lib/seo/site-url';

/** Read again at most once an hour. */
export const revalidate = 3600;

/** The listed pages that no resource names. `tests/sitemap.test.ts` fails when a page with a canonical address is missing. */
const FIXED_PATHS = [
  '/home', '/products', '/collection/accessories', '/articles', '/articles/makeup-looks', '/support', '/about', '/stores', '/loyalty',
];

/**
 * Every page that may be listed, by its canonical address (spec #526). A read that fails fails the whole answer, never a
 * shorter list: Next then keeps serving the last one it made, and at build time the build stops.
 */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteUrl()) return [];

  const [collections, products, { featured, articles }, guides, policies] = await Promise.all([
    catalog.listCollections(),
    catalog.listProducts(),
    editorial.listArticles(),
    support.listGuides(),
    Promise.all(policyNameSchema.options.map((name) => support.getPolicyByName(name))),
  ]);
  const paths = [
    ...FIXED_PATHS,
    ...collections.map(({ slug }) => `/collection/${slug}`),
    ...products.map(({ slug }) => `/product/${slug}`),
    ...[...(featured ? [featured] : []), ...articles].map(({ slug }) => `/articles/${slug}`),
    ...guides.map(({ slug }) => `/support/guides/${slug}`),
    ...policies.flatMap((policy) => (policy ? [`/support/policies/${policy.name}`] : [])),
  ];

  return locales.flatMap((locale) => paths.flatMap((path) => {
    const url = canonicalUrl(locale, path);
    return url ? [{ url }] : [];
  }));
}
