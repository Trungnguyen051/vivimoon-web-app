import { describe, it, expect } from 'vitest';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { catalog } from '@/lib/api/resources/catalog';
import { support } from '@/lib/api/resources/support';
import type { ProductMenu } from '@/lib/api/schemas/catalog';
import { menuGroupHref, menuValueHref, type MenuValue } from '@/components/layout/facet-value';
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

/** The product menu as the shell receives it: the catalog's product-menu read (spec #365). */
const menu = await catalog.getProductMenu();

/**
 * Every href the Sản phẩm menu offers, walked from the read: where each group's name leads (the
 * unfiltered list at its filter section, or the accessory page), Products Home, which "Xem tất cả"
 * opens under every group, and one per value.
 */
function menuHrefs(read: ProductMenu, locale: Locale): string[] {
  return [
    ...read.groups.map((group) => menuGroupHref(group.id, locale)),
    `/${locale}/products`,
    ...read.groups.flatMap((group) => group.values.map((value) => menuValueHref(value, locale))),
  ];
}

/**
 * Every href the nav can produce, across all three kinds of entry.
 *
 * The facet browser is the reason this takes a locale: `NavItem` holds none of its hrefs,
 * which come from the product-menu read (#87, spec #365). A guard that walked only what
 * `NavItem` holds literally would wave through every link the Sản Phẩm menu actually offers.
 */
function hrefsOf(item: NavItem, locale: Locale): string[] {
  if (item.kind === 'group') return item.items.map((child) => child.href);
  // Sản phẩm's own link, to Products Home, and every link its panel offers.
  if (item.kind === 'facets') return [item.href, ...menuHrefs(menu, locale)];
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

  it('fails a nav link to a Policy that does not exist', async () => {
    await expect(expectBacked(['/vi/support/policies/refunds'])).rejects.toThrow(/does not exist/);
  });

  it('opens, for every menu value, a list that offers its option', async () => {
    expect(await offeredNowhere(menu)).toEqual([]);
  });

  // The guard goes red for a menu value with no destination: an option the list does not offer.
  it('fails a menu value whose option the list does not offer', async () => {
    const [color, ...rest] = menu.groups;
    const stray = { ...color, values: [...color.values, { ...color.values[0], filter: { group: 'color' as const, option: 'teal' } }] };
    expect(await offeredNowhere({ groups: [stray, ...rest] })).toEqual(['/vi/collection/all-lenses?color=teal']);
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

/**
 * The menu values whose option the product list does not offer, as hrefs: a menu row that
 * opens the list with no option on and no chip showing (spec #365 story 72).
 */
async function offeredNowhere(read: ProductMenu): Promise<string[]> {
  const { groups } = (await catalog.getListing())!;
  const offered = new Set(groups.flatMap((group) => group.options.map((option) => `${group.id}:${option.id}`)));
  return read.groups.flatMap((group): MenuValue[] => group.values)
    .filter((value) => 'filter' in value && !offered.has(`${value.filter.group}:${value.filter.option}`))
    .map((value) => menuValueHref(value, 'vi'));
}

/** The dynamic-destination check: each href that resolves through a dynamic segment names a resource that exists. */
async function expectBacked(hrefs: string[]) {
  const dynamic = hrefs.filter((href) => resolveRoute(SEGMENT_ROOT, routeSegments(href))?.viaDynamic);
  const slugs = new Set((await catalog.listCollections()).map((collection) => collection.slug));

  for (const href of dynamic) {
    const [segment, slug, name] = routeSegments(href);

    // The footer's Policy pages: `/support/policies/<name>`.
    if (segment === 'support' && slug === 'policies') {
      expect(await support.getPolicyByName(name), `nav links to a Policy that does not exist: ${href}`).not.toBeNull();
      continue;
    }

    // Collections are the only other dynamic destination the nav offers. A new one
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
