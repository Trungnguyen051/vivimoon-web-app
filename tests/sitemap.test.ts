import { describe, it, expect, vi, beforeEach, afterEach, onTestFinished } from 'vitest';
import type { Metadata } from 'next';
import robots from '@/app/robots';
import sitemap from '@/app/sitemap';
import { catalog } from '@/lib/api/resources/catalog';
import { editorial } from '@/lib/api/resources/editorial';
import { support } from '@/lib/api/resources/support';
import { policyNameSchema } from '@/lib/api/schemas/support';
import { locales } from '@/lib/i18n/config';
import { SEGMENT_ROOT } from './route-tree';
import { sourceFiles } from './source-files';

// The two private pages that ask for an order before they name themselves.
vi.mock('@/lib/api/server-fetch', () => ({ fetchViaSelf: async () => Response.json({ ok: true, data: {} }) }));

beforeEach(() => vi.stubEnv('SITE_URL', 'https://example.com'));
afterEach(() => vi.unstubAllEnvs());

/** Every page under the language segment, by its route: `collection/[slug]`. Route groups name nothing. */
const ROUTES = Object.fromEntries(sourceFiles(SEGMENT_ROOT)
  .filter((file) => file.endsWith('/page.tsx'))
  .map((file) => [file.slice(SEGMENT_ROOT.length + 1, -'/page.tsx'.length).replace(/\([^)]*\)\//g, '').replace(/\/?\([^)]*\)$/, ''), file]));

/** What fills each dynamic route, from the resource that serves it. A private one needs any value: it must name no canonical. */
const PARAMS: Record<string, () => Promise<Record<string, string>[]>> = {
  'account/orders/[id]': async () => [{ id: 'order-seed-1' }],
  'checkout/qr/[code]': async () => [{ code: 'VVM-SEED0001' }],
  'collection/[slug]': async () => (await catalog.listCollections()).map(({ slug }) => ({ slug })),
  'product/[slug]': async () => (await catalog.listProducts()).map(({ slug }) => ({ slug })),
  'articles/[slug]': async () => {
    const { featured, articles } = await editorial.listArticles();
    return [featured!, ...articles].map(({ slug }) => ({ slug }));
  },
  'support/guides/[slug]': async () => (await support.listGuides()).map(({ slug }) => ({ slug })),
  'support/policies/[name]': async () => policyNameSchema.options.map((name) => ({ name })),
};

/** The canonical address each page names for itself: what the sitemap has to agree with. */
async function canonicals() {
  const named: string[] = [];
  for (const [route, file] of Object.entries(ROUTES)) {
    const { generateMetadata } = await import(/* @vite-ignore */ `../${file}`);
    // A page that only redirects names nothing, and the catch-all is never anything but not found.
    if (!generateMetadata || route === '[...rest]') continue;
    if (route.includes('[')) expect(PARAMS, `say what fills ${route}`).toHaveProperty([route]);
    for (const params of route.includes('[') ? await PARAMS[route]() : [{}]) {
      for (const locale of locales) {
        const props = { params: Promise.resolve({ locale, ...params }), searchParams: Promise.resolve({}) };
        const { alternates, openGraph } = (await generateMetadata(props)) as Metadata;
        // Its own address, which an unlisted page shows in a shared link only.
        const address = route.replace(/\[(\w+)\]/g, (_, name: string) => (params as Record<string, string>)[name]);
        expect(openGraph?.url, route).toBe(`https://example.com/${locale}/${address}`);
        if (alternates?.canonical) named.push(String(alternates.canonical));
      }
    }
  }
  return named.sort();
}

const listed = async () => (await sitemap()).map((entry) => entry.url).sort();

describe('the sitemap', () => {
  // A page marked unlisted names no canonical address, so one that got into the sitemap would differ here.
  it('holds exactly the addresses the pages name as canonical: every listed page, no unlisted one', async () => {
    expect(await listed()).toEqual(await canonicals());
  });

  it('holds the pages the spec names, in Vietnamese only', async () => {
    const urls = await listed();
    const fixed = ['home', 'products', 'collection/all-lenses', 'collection/accessories', 'product/aqua-daily-clear', 'articles',
      'articles/makeup-looks', 'articles/mau-lens-hop-tong-da-vang', 'support', 'support/guides/cach-deo-va-thao-lens',
      'support/policies/returns-warranty', 'about', 'stores', 'loyalty'];
    expect(urls).toEqual(expect.arrayContaining(fixed.map((path) => `https://example.com/vi/${path}`)));
    expect(urls.filter((url) => !url.startsWith('https://example.com/vi/'))).toEqual([]);
    expect(new Set(urls).size).toBe(urls.length);
    expect((await sitemap()).filter((entry) => entry.alternates)).toEqual([]);
  });

  it('is empty, and reads nothing, while SITE_URL is', async () => {
    vi.stubEnv('SITE_URL', '');
    const read = vi.spyOn(catalog, 'listProducts');
    expect(await sitemap()).toEqual([]);
    expect(read).not.toHaveBeenCalled();
    read.mockRestore();
  });

  it('leaves out a Lead Article and a Policy the reads do not have', async () => {
    const reads = [
      vi.spyOn(editorial, 'listArticles').mockResolvedValueOnce({ featured: null, articles: [], total: 0 }),
      vi.spyOn(support, 'getPolicyByName').mockResolvedValue(null),
    ];
    onTestFinished(() => reads.forEach((read) => read.mockRestore()));
    const urls = await listed();
    expect(urls).toContain('https://example.com/vi/support');
    expect(urls.filter((url) => /\/articles\/(?!makeup-looks$)|\/policies\//.test(url))).toEqual([]);
  });

  it('fails whole when a read fails, so the last good one keeps being served', async () => {
    const read = vi.spyOn(support, 'listGuides').mockRejectedValueOnce(new Error('down'));
    await expect(sitemap()).rejects.toThrow('down');
    read.mockRestore();
  });
});

describe('the robots file', () => {
  const rules = { userAgent: '*', allow: '/', disallow: '/api/' };

  it('keeps crawlers out of the API and points at the sitemap', () => {
    expect(robots()).toEqual({ rules, sitemap: 'https://example.com/sitemap.xml' });
  });

  it('has no sitemap line while SITE_URL is empty', () => {
    vi.stubEnv('SITE_URL', '');
    expect(robots()).toEqual({ rules });
  });
});
