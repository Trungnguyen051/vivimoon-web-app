import { describe, it, expect, vi, afterEach } from 'vitest';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MegaNav } from './mega-nav';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { locales } from '@/lib/i18n/config';
import { LENS_FACETS, facetHref, facetValueHref } from '@/lib/products/lens-facets';
import { getNavItems } from './nav-items';
import { valueLabel } from './facet-value';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';

const FACETS = viDict.nav.facets;
const NAV = getNavItems(viDict, 'vi');

const pathname = vi.hoisted(() => ({ current: '/vi/home' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

const productsLink = () => screen.getByRole('link', { name: viDict.nav.products });

/** Opens Sản phẩm by hovering it and hands back Màu sắc's first value. */
async function openProducts() {
  render(<MegaNav locale="vi" dict={viDict} />);
  await userEvent.hover(productsLink());
  return screen.findByRole('link', { name: viDict.home.shopByFilter.colors.brown });
}

describe('MegaNav', () => {
  it('shows the five entries of the menu definition, in order', () => {
    render(<MegaNav locale="vi" dict={viDict} />);

    const shown = [...document.querySelectorAll('a, button')].map((el) => el.textContent?.trim());
    expect(shown).toEqual(NAV.map((item) => item.label));
    expect(shown).toEqual(['Về Vivimoon', 'Sản phẩm', 'Kiến thức', 'Hỗ trợ', 'Tra cứu']);
  });

  it('leads each plain entry to its page', () => {
    render(<MegaNav locale="vi" dict={viDict} />);

    for (const item of NAV) {
      if (item.kind === 'link') expect(screen.getByRole('link', { name: item.label })).toHaveAttribute('href', item.href);
    }
  });

  describe('Sản phẩm', () => {
    it.each(locales)('is a link to Products Home, a page that exists, in %s', (locale) => {
      const dict = getDictionary(locale);
      render(<MegaNav locale={locale} dict={dict} />);

      const href = screen.getByRole('link', { name: dict.nav.products }).getAttribute('href');
      expect(href).toBe(`/${locale}/products`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href!, { stripLocale: true }))).not.toBeNull();
    });

    it('opens its panel on hover', async () => {
      expect(await openProducts()).toBeInTheDocument();
    });

    it('opens its panel on focus', async () => {
      render(<MegaNav locale="vi" dict={viDict} />);

      await userEvent.tab();
      expect(productsLink()).not.toHaveFocus();
      await userEvent.tab();

      expect(productsLink()).toHaveFocus();
      expect(await screen.findByRole('link', { name: viDict.home.shopByFilter.colors.brown })).toBeInTheDocument();
    });

    it('opens its panel on click', async () => {
      render(<MegaNav locale="vi" dict={viDict} />);

      // A click is also a navigation to Products Home; the panel shows while the page changes.
      productsLink().addEventListener('click', (event) => event.preventDefault());
      await userEvent.click(productsLink());

      expect(await screen.findByRole('link', { name: viDict.home.shopByFilter.colors.brown })).toBeInTheDocument();
      expect(productsLink()).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('the Sản phẩm panel', () => {
    it('offers the four groups in the drawn order, with Màu sắc showing on open', async () => {
      await openProducts();

      const names = LENS_FACETS.map((facet) => FACETS[facet.id]);
      const offered = screen.getAllByRole('link').map((link) => link.textContent).filter((text) => names.includes(text!));
      expect(offered).toEqual(names);
      expect(names).toEqual(['Màu sắc', 'Hạn sử dụng', 'Đường kính (GDIA)', 'Phụ kiện']);
      expect(screen.getByRole('link', { name: FACETS.color })).toHaveAttribute('aria-current', 'true');
    });

    it('offers Chất liệu nowhere', async () => {
      await openProducts();

      expect(screen.queryByText('Chất liệu')).not.toBeInTheDocument();
    });

    it('offers every value of every group, each opening the list with its one filter, colours with their swatches', async () => {
      await openProducts();

      for (const facet of LENS_FACETS) {
        await userEvent.hover(screen.getByRole('link', { name: FACETS[facet.id] }));
        const values = await screen.findByRole('list', { name: FACETS[facet.id] });
        expect(within(values).getAllByRole('link')).toHaveLength(facet.values.length);

        for (const value of facet.values) {
          const link = within(values).getByRole('link', { name: valueLabel(value, viDict) });
          expect(link, `${facet.id}/${value.id}`).toHaveAttribute('href', facetValueHref(value, 'vi'));
          const swatches = link.querySelectorAll('[aria-hidden="true"] > span');
          expect(swatches, `${facet.id}/${value.id} swatches`).toHaveLength(value.kind === 'colour' ? value.entry.swatches.length : 0);
        }
      }
    });

    it("points every group's name at the unfiltered product list", async () => {
      await openProducts();

      for (const facet of LENS_FACETS) {
        expect(screen.getByRole('link', { name: FACETS[facet.id] })).toHaveAttribute('href', facetHref('vi'));
      }
      expect(facetHref('vi')).toBe('/vi/collection/all-lenses');
    });

    /** Designer gap 6: the desktop Phụ kiện panel draws none. */
    it.each(LENS_FACETS.map((facet) => [facet.id, facet.id !== 'accessories'] as const))(
      'offers "Xem tất cả" to the unfiltered list under %s: %s',
      async (id, offered) => {
        await openProducts();
        await userEvent.hover(screen.getByRole('link', { name: FACETS[id] }));
        await screen.findByRole('list', { name: FACETS[id] });

        const seeAll = screen.queryByRole('link', { name: viDict.nav.seeAll });
        if (offered) expect(seeAll).toHaveAttribute('href', facetHref('vi'));
        else expect(seeAll).not.toBeInTheDocument();
      },
    );

    /**
     * One DOM serves both input modes, so arrowing must do what hovering does. A separate
     * flattened structure for keyboard users was rejected as two things that can drift.
     */
    it('moves between groups with the arrow keys, announcing which one is showing', async () => {
      await openProducts();

      screen.getByRole('link', { name: FACETS.color }).focus();
      await userEvent.keyboard('{ArrowDown}');

      expect(screen.getByRole('link', { name: FACETS.expiry })).toHaveFocus();
      expect(screen.getByRole('link', { name: FACETS.expiry })).toHaveAttribute('aria-current', 'true');
      expect(screen.getByRole('link', { name: FACETS.color })).not.toHaveAttribute('aria-current');
      // The values list is named by its group, so moving into it says whose values these are.
      expect(await screen.findByRole('list', { name: FACETS.expiry })).toContainElement(
        screen.getByRole('link', { name: viDict.filters.replacements.daily }),
      );

      await userEvent.keyboard('{ArrowUp}');
      expect(screen.getByRole('link', { name: FACETS.color })).toHaveFocus();
      expect(await screen.findByRole('list', { name: FACETS.color })).toBeInTheDocument();
    });

    it("lets Tab leave the groups for the active group's values", async () => {
      await openProducts();

      screen.getByRole('link', { name: FACETS.color }).focus();
      // One stop for the whole column: Tab leaves it for the values, not the other three groups.
      await userEvent.tab();

      expect(screen.getByRole('link', { name: viDict.home.shopByFilter.colors.brown })).toHaveFocus();
    });

    /** A group change crossfades, so the old values stay drawn for a moment; nobody may reach them. */
    it('keeps the fading-out values from screen readers and the keyboard', async () => {
      await openProducts();

      screen.getByRole('link', { name: FACETS.color }).focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(screen.queryByRole('link', { name: viDict.home.shopByFilter.colors.brown })).not.toBeInTheDocument();

      await userEvent.tab();
      expect(screen.getByRole('link', { name: viDict.filters.replacements.daily })).toHaveFocus();
    });

    it('closes on Escape', async () => {
      await openProducts();

      screen.getByRole('link', { name: FACETS.color }).focus();
      await userEvent.keyboard('{Escape}');

      await vi.waitFor(() =>
        expect(screen.queryByRole('link', { name: viDict.home.shopByFilter.colors.brown })).not.toBeInTheDocument(),
      );
      expect(productsLink()).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('Tra cứu', () => {
    it.each(locales)('is not a link, and its panel offers the two lookups, in %s', async (locale) => {
      const dict = getDictionary(locale);
      const lookup = getNavItems(dict, locale).find((item) => item.id === 'lookup');
      if (lookup?.kind !== 'group') throw new Error('Tra cứu is not a group');
      render(<MegaNav locale={locale} dict={dict} />);

      expect(screen.queryByRole('link', { name: dict.nav.lookup })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: dict.nav.lookup }));

      for (const child of lookup.items) {
        expect(await screen.findByRole('link', { name: child.label })).toHaveAttribute('href', child.href);
      }
      expect(lookup.items.map((child) => child.href)).toEqual([`/${locale}/loyalty`, `/${locale}/orders/track`]);
    });

    it('closes on Escape', async () => {
      render(<MegaNav locale="vi" dict={viDict} />);
      await userEvent.click(screen.getByRole('button', { name: viDict.nav.lookup }));
      await screen.findByRole('link', { name: viDict.nav.loyaltyLookup });

      await userEvent.keyboard('{Escape}');

      await vi.waitFor(() => expect(screen.queryByRole('link', { name: viDict.nav.loyaltyLookup })).not.toBeInTheDocument());
    });
  });

  /**
   * The current section (spec #326): Sản phẩm on Products Home, any collection page and any
   * product page; Kiến thức on the article list and an article; Hỗ trợ on every support and
   * policy page; Tra cứu on both lookups; nothing anywhere else, About included.
   *
   * Every page under the locale is walked from the route tree, so a page added later fails here
   * until someone decides which section it belongs to.
   */
  describe('the current section', () => {
    afterEach(() => {
      pathname.current = '/vi/home';
    });

    /** Each page route, as its file path under the locale with route groups dropped. */
    const SECTION_OF: Record<string, (typeof NAV)[number]['id'] | null> = {
      'products': 'products',
      'collection/[slug]': 'products',
      'collection/accessories': 'products',
      'product/[slug]': 'products',
      'articles': 'knowledge',
      'articles/[slug]': 'knowledge',
      'support': 'support',
      'support/faq': 'support',
      'support/guides/[slug]': 'support',
      'support/policies/complaints': 'support',
      'support/policies/privacy': 'support',
      'support/policies/terms': 'support',
      'support/policies/promotions': 'support',
      'loyalty': 'lookup',
      'orders/track': 'lookup',
      'home': null,
      'about': null,
      'stores': null,
      'quiz': null,
      'cart': null,
      'checkout': null,
      'checkout/qr/[code]': null,
      'checkout/success': null,
      'sign-in': null,
      'sign-up': null,
      'forgot-password': null,
      'account': null,
      'account/addresses': null,
      'account/favorites': null,
      'account/loyalty': null,
      'account/orders': null,
      'account/orders/[id]': null,
      'account/orders/[id]/review/[lineKey]': null,
      'account/profile': null,
      'account/vouchers': null,
      '[...rest]': null,
    };

    function pageRoutes(dir = SEGMENT_ROOT): string[] {
      return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const path = join(dir, entry.name);
        if (entry.isDirectory()) return pageRoutes(path);
        if (entry.name !== 'page.tsx') return [];
        return [relative(SEGMENT_ROOT, dir).split(sep).filter((segment) => !/^\(.+\)$/.test(segment)).join('/')];
      });
    }

    /** A URL for the route: a dynamic segment takes a sample value, the catch-all an unknown path. */
    const urlFor = (route: string, locale: string) =>
      `/${locale}/${route.replace('[...rest]', 'no/such/page').replace(/\[[^\]]+\]/g, 'sample')}`.replace(/\/$/, '');

    it('knows every page under the locale', () => {
      expect(pageRoutes().sort()).toEqual(Object.keys(SECTION_OF).sort());
    });

    const cases = locales.flatMap((locale) =>
      Object.entries(SECTION_OF).map(([route, section]) => [urlFor(route, locale), section, locale] as const),
    );

    it.each(cases)('on %s marks %s', (url, section, locale) => {
      pathname.current = url;
      const dict = getDictionary(locale);
      render(<MegaNav locale={locale} dict={dict} />);

      for (const item of getNavItems(dict, locale)) {
        const element = screen.getByRole(item.kind === 'group' ? 'button' : 'link', { name: item.label });
        if (item.id === section) {
          const onOwnPage = 'href' in item && item.href === url;
          // The underline is drawn from `aria-current`, so this is the mark both seen and heard.
          expect(element, `${item.id} on ${url}`).toHaveAttribute('aria-current', onOwnPage ? 'page' : 'true');
        } else {
          expect(element, `${item.id} on ${url}`).not.toHaveAttribute('aria-current');
        }
      }
    });

    it('marks Sản phẩm on a filtered product list too', () => {
      pathname.current = '/vi/collection/all-lenses';
      render(<MegaNav locale="vi" dict={viDict} />);

      expect(productsLink()).toHaveAttribute('aria-current', 'true');
    });

    it('marks no section on a path that only starts like one', () => {
      pathname.current = '/vi/productsale';
      render(<MegaNav locale="vi" dict={viDict} />);

      for (const element of [...screen.getAllByRole('link'), screen.getByRole('button', { name: viDict.nav.lookup })]) {
        expect(element).not.toHaveAttribute('aria-current');
      }
    });
  });
});
