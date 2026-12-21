import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { Locale } from '@/lib/i18n/config';

/** A destination inside the nav: a top-level item or one of a group's links, such as Tra cứu's lookups. */
export type NavLink = { id: string; label: string; href: string };

/**
 * One top-level entry in the primary nav. A third kind used to exist — inert `text`,
 * for an item with nowhere to point — so that no dead link could ship while its own
 * ticket was open (#40). #42 routed Kiến thức and #72 routed Hỗ trợ, which emptied
 * that variant, and an alternative with no members stops being a guarantee. What
 * replaced it is `tests/nav-destinations.test.ts`: an href resolving to a route
 * nobody built now fails CI rather than 404ing in production.
 */
export type NavItem =
  | ({ kind: 'link' } & NavLink)
  | { kind: 'group'; id: string; label: string; items: NavLink[] }
  /**
   * Sản phẩm, which browses the catalog by Lens Facet rather than listing collections
   * (#87). It carries no items of its own: the four Lens Facets and their values are the
   * catalog's product-menu read (spec #365), handed to the desktop panel and the mobile drawer
   * alike, so the two cannot offer a shopper different things. Its own `href` is Products Home, which the desktop item
   * links to (spec #326) and both menus' "Xem tất cả" open (spec #436); the mobile row itself only opens and closes.
   */
  | { kind: 'facets'; id: string; label: string; href: string };

/** Primary storefront navigation, shared by the desktop MegaNav and the mobile drawer. */
export function getNavItems(dict: Dictionary, locale: Locale): NavItem[] {
  return [
    { kind: 'link', id: 'about', label: dict.nav.about, href: `/${locale}/about` },
    // The collections this replaced lost their only link from the header; new-arrivals,
    // bestsellers and sale keep their routes, and the coloured and daily ones are gone (spec #365).
    // Whether they get another one is a merchandising decision for Vivimoon (#114).
    { kind: 'facets', id: 'products', label: dict.nav.products, href: `/${locale}/products` },
    { kind: 'link', id: 'knowledge', label: dict.nav.knowledge, href: `/${locale}/articles` },
    { kind: 'link', id: 'support', label: dict.nav.support, href: `/${locale}/support` },
    // A group, not a link: "Tra cứu" itself goes nowhere and offers the two lookups (spec #326).
    {
      kind: 'group', id: 'lookup', label: dict.nav.lookup, items: [
        { id: 'loyalty', label: dict.nav.loyaltyLookup, href: `/${locale}/loyalty` },
        { id: 'order-tracking', label: dict.nav.orderTracking, href: `/${locale}/orders/track` },
      ],
    },
  ];
}
