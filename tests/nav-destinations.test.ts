import { describe, it, expect } from 'vitest';
import { locales, type Locale } from '@/lib/i18n/config';
import { facetHrefs } from '@/lib/products/lens-facets';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { catalog } from '@/lib/api/resources/catalog';
import { getNavItems, type NavItem } from '@/components/layout/nav-items';
import { footerLinks } from '@/components/layout/footer';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from './route-tree';
import { DELETED_COLLECTION_SLUGS } from './deleted-collections';

/**
 * `NavItem` used to carry a third kind — inert `text`, for an item with nowhere to
 * point — which made it impossible *by construction* for a routeless entry to render
 * as a link (#40). #72 gave Hỗ trợ a route, emptying that variant, and deleting it
 * took the compile-time guarantee with it. This is that guarantee, held by a test
 * instead. Same trick as `a11y-labels.test.ts` — a rule the compiler can't hold.
 *
 * A route existing on disk is only half of it. `collection/[slug]` matches *any*
 * slug, and the page calls `notFound()` when the catalog has no such collection —
 * so renaming a collection in the fixtures would leave a green build and a nav link
 * that 404s. A dynamic match is therefore checked against the real data too.
 *
 * The resolver itself lives in `route-tree.ts`, shared with the guard over authored
 * content links (`authored-links.test.ts`).
 */

/**
 * Every href the nav can produce, across all three kinds of entry.
 *
 * The facet browser is the reason this takes a locale: it carries no hrefs of its own,
 * only the four Lens Facets, and each facet contributes its own destination plus one per
 * value (#87). A guard that walked only what `NavItem` holds literally would wave through
 * every link the Sản Phẩm menu actually offers.
 */
function hrefsOf(item: NavItem, locale: Locale): string[] {
  if (item.kind === 'group') return item.items.map((child) => child.href);
  // Sản phẩm's own link, to Products Home, and every link its panel offers.
  if (item.kind === 'facets') return [item.href, ...facetHrefs(locale)];
  return [item.href];
}

/** The footer's page links (spec #326). Its `tel:` and `mailto:` are not routes and are tested in `footer.test.tsx`. */
function footerHrefs(locale: Locale): string[] {
  const { policies, allPolicies, allStores } = footerLinks(getDictionary(locale), locale);
  return [...policies, allPolicies, allStores].map((link) => link.href);
}

function hrefsFor(locale: Locale): string[] {
  return [...getNavItems(getDictionary(locale), locale).flatMap((item) => hrefsOf(item, locale)), ...footerHrefs(locale)];
}

function navHrefs(): string[] {
  return locales.flatMap(hrefsFor);
}

/** Nav hrefs are built under a locale prefix, which is not part of the route. */
const routeSegments = (href: string) => pathSegments(href, { stripLocale: true });

/** The hrefs that reach no route: only the catch-all 404 matches them. */
const routeless = (hrefs: string[]) => hrefs.filter((href) => !resolveRoute(SEGMENT_ROOT, routeSegments(href)));

describe('nav destinations', () => {
  it('points every nav item at a route that exists', () => {
    const dangling = routeless(navHrefs());

    expect(dangling, `nav items with no route:\n${dangling.join('\n')}`).toEqual([]);
  });

  it('prefixes every nav href with the locale it was built for', () => {
    for (const locale of locales) {
      // Group children carry their own hrefs, and a child pointing at the wrong
      // locale would walk a Vietnamese shopper into the English storefront.
      for (const href of hrefsFor(locale)) {
        expect(href).toMatch(new RegExp(`^/${locale}/`));
      }
    }
  });

  it('backs every dynamic destination with a resource that exists', async () => {
    await expectBacked(navHrefs());
  });

  // The guard goes red for the scored quiz's page, which spec #365 deleted.
  it('fails a nav link to /quiz', () => {
    expect(routeless(['/vi/quiz', '/en/quiz?answers=a'])).toEqual(['/vi/quiz', '/en/quiz?answers=a']);
  });

  // The guard goes red for the Collections spec #365 deleted, walked from their list.
  it.each(DELETED_COLLECTION_SLUGS)('fails a nav link to the deleted Collection %s', async (slug) => {
    await expect(expectBacked([`/vi/collection/${slug}?color=brown`])).rejects.toThrow(/does not exist/);
  });
});

/** The dynamic-destination check: each href that resolves through a dynamic segment names a resource that exists. */
async function expectBacked(hrefs: string[]) {
  const dynamic = hrefs.filter((href) => resolveRoute(SEGMENT_ROOT, routeSegments(href))?.viaDynamic);
  const slugs = new Set((await catalog.listCollections()).map((collection) => collection.slug));

  for (const href of dynamic) {
    const [segment, slug] = routeSegments(href);

    // Collections are the only dynamic destination the nav offers. A new one
    // resolves through `[param]` and lands here unguarded, so it fails loudly
    // until someone extends this check rather than passing by default.
    expect(segment, `unguarded dynamic nav destination: ${href}`).toBe('collection');
    expect(slugs, `nav links to a collection that does not exist: ${href}`).toContain(slug);
  }
}

/**
 * A Lens Facet value links into a filtered collection — `…/collection/all-lenses?color=brown`
 * — and a facet name links to that collection with its filter control focused, which is a
 * fragment (#87). Neither shape exists in the nav yet, which is why this is held here rather
 * than discovered later.
 *
 * What these shapes do today is fail — all of them, and all of them loudly. The point is that
 * every one is a *false positive* on a legitimate destination rather than a real dead link
 * caught. `routeSegments` split a path on `/` and kept whatever it found, so `/en/about#expiry`
 * resolved to nothing and read as dangling, while `/en/collection/all-lenses?color=brown`
 * resolved through `[slug]` and then failed the slug comparison carrying its query. A guard
 * that rejects the destinations the menu is being built to offer is one whoever hits it deletes.
 *
 * Today's nav emits no filtered href, so synthetic ones are the only inputs that exercise
 * this. They are checked against the real route tree and the real resolver, not a stub.
 */
describe('a nav href carrying a query string or a fragment', () => {
  const COLLECTION = '/en/collection/all-lenses';
  const STATIC = '/en/about';

  it('resolves to the same route as the same href without one', () => {
    for (const plain of [COLLECTION, STATIC]) {
      const expected = resolveRoute(SEGMENT_ROOT, routeSegments(plain));
      expect(expected, `${plain} should resolve before anything is appended`).not.toBeNull();

      for (const suffix of ['?color=brown', '#expiry', '?color=brown&sort=newest#expiry']) {
        const href = `${plain}${suffix}`;
        expect(resolveRoute(SEGMENT_ROOT, routeSegments(href)), href).toEqual(expected);
      }
    }
  });

  it('still fails when the path itself has no route', () => {
    for (const href of ['/en/nope', '/en/nope?color=brown', '/en/nope#expiry']) {
      expect(resolveRoute(SEGMENT_ROOT, routeSegments(href)), href).toBeNull();
    }
  });

  it('hands the dynamic-destination check a slug with nothing appended', () => {
    expect(routeSegments(`${COLLECTION}?color=brown#expiry`)).toEqual(['collection', 'all-lenses']);
  });
});
