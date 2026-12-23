import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest';
import { readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MegaNav } from './mega-nav';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { locales, type Locale } from '@/lib/i18n/config';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { fill } from '@/lib/i18n/fill';
import CollectionPage from '@/app/[locale]/collection/[slug]/page';
import ProductsHomePage from '@/app/[locale]/products/page';
import { getNavItems } from './nav-items';
import { menuValueHref, swatchOf } from './facet-value';
import { browserMarks, markFiltersHidden } from '@/lib/products/listing-marks';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';

const FACETS = viDict.nav.facets;
const NAV = getNavItems(viDict, 'vi');

const pathname = vi.hoisted(() => ({ current: '/vi/home', search: '' }));
const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/headers', () => import('@/tests/browser-cookies'));
vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next/navigation')>()),
  usePathname: () => pathname.current,
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh, prefetch: vi.fn() }),
  useSearchParams: () => new URLSearchParams(pathname.search),
}));

/** The menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();
/** Màu sắc's first value, which the panel shows on open. */
const FIRST_COLOUR = MENU.groups[0].values[0].label.vi;

const productsLink = () => screen.getByRole('link', { name: viDict.nav.products });

/** Opens Sản phẩm by hovering it and hands back Màu sắc's first value. */
async function openProducts(locale: Locale = 'vi') {
  render(<MegaNav locale={locale} dict={getDictionary(locale)} menu={MENU} />);
  await userEvent.hover(screen.getByRole('link', { name: getDictionary(locale).nav.products }));
  return screen.findByRole('link', { name: MENU.groups[0].values[0].label[locale] });
}

/** Follows a link through the product list's own page, as a shopper landing on it would. */
async function follow(href: string, locale: Locale) {
  cleanup();
  const url = new URL(href, 'https://vivimoon.test');
  pathname.search = url.search;
  render(await CollectionPage({
    params: Promise.resolve({ locale, slug: url.pathname.split('/collection/')[1] }),
    searchParams: Promise.resolve(Object.fromEntries(url.searchParams)),
  }));
}

describe('MegaNav', () => {
  it('shows the five entries of the menu definition, in order', () => {
    render(<MegaNav locale="vi" dict={viDict} menu={MENU} />);

    const shown = [...document.querySelectorAll('a, button')].map((el) => el.textContent?.trim());
    expect(shown).toEqual(NAV.map((item) => item.label));
    expect(shown).toEqual(['Về Vivimoon', 'Sản phẩm', 'Kiến thức', 'Hỗ trợ', 'Tra cứu']);
  });

  it('leads each plain entry to its page', () => {
    render(<MegaNav locale="vi" dict={viDict} menu={MENU} />);

    for (const item of NAV) {
      if (item.kind === 'link') expect(screen.getByRole('link', { name: item.label })).toHaveAttribute('href', item.href);
    }
  });

  describe('Sản phẩm', () => {
    it.each(locales)('is a link to Products Home, a page that exists, in %s', (locale) => {
      const dict = getDictionary(locale);
      render(<MegaNav locale={locale} dict={dict} menu={MENU} />);

      const href = screen.getByRole('link', { name: dict.nav.products }).getAttribute('href');
      expect(href).toBe(`/${locale}/products`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href!, { stripLocale: true }))).not.toBeNull();
    });

    it('opens its panel on hover', async () => {
      expect(await openProducts()).toBeInTheDocument();
    });

    it('opens its panel on focus', async () => {
      render(<MegaNav locale="vi" dict={viDict} menu={MENU} />);

      await userEvent.tab();
      expect(productsLink()).not.toHaveFocus();
      await userEvent.tab();

      expect(productsLink()).toHaveFocus();
      expect(await screen.findByRole('link', { name: FIRST_COLOUR })).toBeInTheDocument();
    });

    it('opens its panel on click', async () => {
      render(<MegaNav locale="vi" dict={viDict} menu={MENU} />);

      // A click is also a navigation to Products Home; the panel shows while the page changes.
      productsLink().addEventListener('click', (event) => event.preventDefault());
      await userEvent.click(productsLink());

      expect(await screen.findByRole('link', { name: FIRST_COLOUR })).toBeInTheDocument();
      expect(productsLink()).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('the Sản phẩm panel', () => {
    it('offers the four groups in the drawn order, with Màu sắc showing on open', async () => {
      await openProducts();

      const names = MENU.groups.map((group) => FACETS[group.id]);
      const offered = screen.getAllByRole('link').map((link) => link.textContent).filter((text) => names.includes(text!));
      expect(offered).toEqual(names);
      expect(names).toEqual(['Màu sắc', 'Hạn sử dụng', 'Đường kính (GDIA)', 'Phụ kiện']);
      expect(screen.getByRole('link', { name: FACETS.color })).toHaveAttribute('aria-current', 'true');
    });

    it('offers Chất liệu nowhere', async () => {
      await openProducts();

      expect(screen.queryByText('Chất liệu')).not.toBeInTheDocument();
    });

    it.each(locales)('offers every value of the read, each opening its page, colours with their swatch picture (%s)', async (locale) => {
      const dict = getDictionary(locale);
      await openProducts(locale);

      for (const group of MENU.groups) {
        await userEvent.hover(screen.getByRole('link', { name: dict.nav.facets[group.id] }));
        const values = await screen.findByRole('list', { name: dict.nav.facets[group.id] });
        expect(within(values).getAllByRole('link')).toHaveLength(group.values.length);

        for (const value of group.values) {
          const link = within(values).getByRole('link', { name: value.label[locale] });
          expect(link, `${group.id}/${value.label.vi}`).toHaveAttribute('href', menuValueHref(value, locale));
          const swatch = swatchOf(value);
          const pictures = [...link.querySelectorAll('img')].map((img) => decodeURIComponent(img.getAttribute('src')!));
          expect(pictures, `${group.id}/${value.label.vi} swatch`).toEqual(swatch ? [expect.stringContaining(swatch)] : []);
        }
      }
    });

    /** Walked from the read: each lens value lands on the list with its one option on and its chip showing. */
    describe.each(locales)('in %s', (locale) => {
      const dict = getDictionary(locale);
      const lensValues = MENU.groups.slice(0, 3).flatMap((group) => group.values.map((value) => [group.id, value] as const));

      afterEach(() => { pathname.search = ''; });

      it.each(lensValues.map(([group, value]) => [group, value.label[locale], value] as const))(
        'a %s value, %s, opens the product list with that one option on and its chip showing',
        async (group, label, value) => {
          await openProducts(locale);
          await userEvent.hover(screen.getByRole('link', { name: dict.nav.facets[group] }));
          const href = within(await screen.findByRole('list', { name: dict.nav.facets[group] }))
            .getByRole('link', { name: label }).getAttribute('href')!;
          if (!('filter' in value)) throw new Error('a lens value carries its filter');

          await follow(href, locale);
          const { groups } = (await mockCatalog.getListing())!;
          const option = groups.find((g) => g.id === value.filter.group)!.options.find((o) => o.id === value.filter.option)!;
          expect(screen.getByRole('button', { name: fill(dict.collection.removeFilter, { name: option.label[locale] }) })).toBeInTheDocument();
          // That one option and no other: one chip in all.
          const chip = fill(dict.collection.removeFilter, { name: '' });
          expect(screen.getAllByRole('button').filter((button) => button.getAttribute('aria-label')?.startsWith(chip) || button.textContent?.startsWith(chip))).toHaveLength(1);
        },
      );
    });

    /**
     * A lens group's name opens the unfiltered list at that group's filter section (spec #436 B1),
     * Phụ kiện's the accessory page (B4). Each address is derived from the read: the group id is
     * the one its values' filter names, never typed here.
     */
    describe.each(locales)('a group name in %s', (locale) => {
      const dict = getDictionary(locale);
      const expected = (group: (typeof MENU.groups)[number]) => {
        const first = group.values[0];
        return 'filter' in first ? `/${locale}/collection/all-lenses#${first.filter.group}` : `/${locale}/collection/accessories`;
      };
      const groupHref = (id: (typeof MENU.groups)[number]['id']) => {
        const href = screen.getByRole('link', { name: dict.nav.facets[id] }).getAttribute('href');
        if (!href) throw new Error(`The group ${id} is not a link`);
        return href;
      };

      afterEach(() => { pathname.search = ''; });

      it.each(MENU.groups.map((group) => group.id))('opens the group %s at its own address', async (id) => {
        await openProducts(locale);
        const group = MENU.groups.find((g) => g.id === id);
        if (!group) throw new Error(`The read has no group ${id}`);

        const href = groupHref(id);
        expect(href).toBe(expected(group));
        expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).not.toBeNull();
      });

      it.each(MENU.groups.filter((group) => 'filter' in group.values[0]).map((group) => group.id))('follows %s to the list with no filter on and its section there', async (id) => {
        await openProducts(locale);
        const first = MENU.groups.find((g) => g.id === id)?.values[0];
        if (!first || !('filter' in first)) throw new Error(`The read has no lens value under ${id}`);
        const href = groupHref(id);
        // Also for a shopper who hid the filters: the press shows them again, for the section is in them.
        markFiltersHidden(true);
        await userEvent.click(document.querySelector(`a[href="${href}"]`)!);

        await follow(href, locale);

        const fragment = new URL(href, 'https://vivimoon.test').hash.slice(1);
        expect(fragment).toBe(first.filter.group);
        const section = document.getElementById(fragment);
        if (!section) throw new Error(`The list has no section #${fragment}`);
        expect(screen.getByRole('complementary')).toContainElement(section);
        // No filter on: no chip, and nothing ticked in the column.
        const chip = fill(dict.collection.removeFilter, { name: '' });
        expect(screen.queryAllByRole('button').filter((b) => b.getAttribute('aria-label')?.startsWith(chip))).toEqual([]);
        expect(within(screen.getByRole('complementary')).queryAllByRole('checkbox', { checked: true })).toEqual([]);
        expect(within(screen.getByRole('complementary')).queryAllByRole('button', { pressed: true })).toEqual([]);
      });
    });

    /** The filters hidden, a group's name pressed on a page: whether the page is asked for again once the link has navigated. */
    describe('a group name pressed with the filters hidden (ADR 0036)', () => {
      const LIST = '/vi/collection/all-lenses';
      const press = async (id: (typeof MENU.groups)[number]['id'], { at = LIST, hidden = true } = {}) => {
        pathname.current = at;
        markFiltersHidden(hidden);
        await openProducts();
        await userEvent.click(screen.getByRole('link', { name: FACETS[id] }));
      };
      beforeEach(() => refresh.mockClear());
      afterEach(() => {
        pathname.current = '/vi/home';
        markFiltersHidden(false);
        vi.restoreAllMocks();
      });

      it.each(MENU.groups.filter((group) => 'filter' in group.values[0]).map((group) => group.id))('asks for the list again on the list itself, where only the hash moves: %s', async (id) => {
        await press(id);
        expect(browserMarks().filtersHidden).toBe(false);
        expect(refresh).toHaveBeenCalledOnce();
      });

      it('asks for nothing from another page, with the filters shown, or without a connection', async () => {
        await press('color', { at: '/vi/articles' });
        cleanup();
        await press('color', { hidden: false });
        cleanup();
        vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
        await press('color');
        expect(browserMarks().filtersHidden).toBe(false);
        expect(refresh).not.toHaveBeenCalled();
      });

      it('asks after the link has navigated, and not at all when the list opens in another tab', async () => {
        pathname.current = LIST;
        await openProducts();
        const color = screen.getByRole('link', { name: FACETS.color });
        for (const key of ['metaKey', 'ctrlKey', 'shiftKey']) {
          markFiltersHidden(true);
          fireEvent.click(color, { [key]: true });
          expect(browserMarks().filtersHidden).toBe(false);
        }
        markFiltersHidden(true);
        fireEvent.click(color);
        expect(refresh).not.toHaveBeenCalled();
        await waitFor(() => expect(refresh).toHaveBeenCalledOnce());
      });

      it('"Phụ kiện", which leads to another page, leaves them hidden', async () => {
        await press('accessories');
        expect(browserMarks().filtersHidden).toBe(true);
        expect(refresh).not.toHaveBeenCalled();
      });
    });

    /** Whichever group is showing, "Xem tất cả" opens Products Home (spec #436 A1), and the link leads to that page. */
    describe.each(locales)('in %s', (locale) => {
      it.each(MENU.groups.map((group) => group.id))('offers "Xem tất cả" under %s, to Products Home', async (id) => {
        const dict = getDictionary(locale);
        await openProducts(locale);
        await userEvent.hover(screen.getByRole('link', { name: dict.nav.facets[id] }));
        await screen.findByRole('list', { name: dict.nav.facets[id] });

        const href = `/${locale}/products`;
        expect(screen.getByRole('link', { name: dict.nav.seeAll })).toHaveAttribute('href', href);
        expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).not.toBeNull();

        cleanup();
        render(await ProductsHomePage({ params: Promise.resolve({ locale }) }));
        expect(screen.getByRole('heading', { name: dict.home.shopByFilter.byColor })).toBeInTheDocument();
      });
    });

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

      expect(screen.getByRole('link', { name: FIRST_COLOUR })).toHaveFocus();
    });

    /** A group change crossfades, so the old values stay drawn for a moment; nobody may reach them. */
    it('keeps the fading-out values from screen readers and the keyboard', async () => {
      await openProducts();

      screen.getByRole('link', { name: FACETS.color }).focus();
      await userEvent.keyboard('{ArrowDown}');
      expect(screen.queryByRole('link', { name: FIRST_COLOUR })).not.toBeInTheDocument();

      await userEvent.tab();
      expect(screen.getByRole('link', { name: viDict.filters.replacements.daily })).toHaveFocus();
    });

    it('closes on Escape', async () => {
      await openProducts();

      screen.getByRole('link', { name: FACETS.color }).focus();
      await userEvent.keyboard('{Escape}');

      await vi.waitFor(() =>
        expect(screen.queryByRole('link', { name: FIRST_COLOUR })).not.toBeInTheDocument(),
      );
      expect(productsLink()).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('Tra cứu', () => {
    it.each(locales)('is not a link, and its panel offers the two lookups, in %s', async (locale) => {
      const dict = getDictionary(locale);
      const lookup = getNavItems(dict, locale).find((item) => item.id === 'lookup');
      if (lookup?.kind !== 'group') throw new Error('Tra cứu is not a group');
      render(<MegaNav locale={locale} dict={dict} menu={MENU} />);

      expect(screen.queryByRole('link', { name: dict.nav.lookup })).not.toBeInTheDocument();
      await userEvent.click(screen.getByRole('button', { name: dict.nav.lookup }));

      for (const child of lookup.items) {
        expect(await screen.findByRole('link', { name: child.label })).toHaveAttribute('href', child.href);
      }
      expect(lookup.items.map((child) => child.href)).toEqual([`/${locale}/loyalty`, `/${locale}/orders/track`]);
    });

    it('closes on Escape', async () => {
      render(<MegaNav locale="vi" dict={viDict} menu={MENU} />);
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
      'articles/makeup-looks': 'knowledge',
      'support': 'support',
      'support/faq': 'support',
      'support/guides/[slug]': 'support',
      'support/policies/[name]': 'support',
      'loyalty': 'lookup',
      'orders/track': 'lookup',
      'home': null,
      'about': null,
      'stores': null,
      'search': null,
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
      'account/orders': null,
      'account/orders/[id]': null,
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
      render(<MegaNav locale={locale} dict={dict} menu={MENU} />);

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
      render(<MegaNav locale="vi" dict={viDict} menu={MENU} />);

      expect(productsLink()).toHaveAttribute('aria-current', 'true');
    });

    it('marks no section on a path that only starts like one', () => {
      pathname.current = '/vi/productsale';
      render(<MegaNav locale="vi" dict={viDict} menu={MENU} />);

      for (const element of [...screen.getAllByRole('link'), screen.getByRole('button', { name: viDict.nav.lookup })]) {
        expect(element).not.toHaveAttribute('aria-current');
      }
    });
  });
});
