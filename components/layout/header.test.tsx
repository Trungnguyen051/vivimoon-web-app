import { popularSearches } from '@/content/search';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, render, screen, waitFor } from '@testing-library/react';
import { atWidth } from '@/tests/at-width';
import userEvent from '@testing-library/user-event';
import { Header } from './header';
import { useCartStore } from '@/features/cart/cart-store';
import { CART_BADGE_HANDLE, CART_ICON_HANDLE, useCartBadgeHold } from '@/features/cart/fly-to-cart';
import { useSessionStore, type SessionStatus } from '@/features/session/session-store';
import { useAuthStore } from '@/features/auth/auth-store';
import { AuthPopup } from '@/features/auth/auth-popup';
import type { CartLine } from '@/lib/api/schemas/cart';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { homePath, locales } from '@/lib/i18n/config';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';

/** The product menu as the shell hands it over: the catalog's product-menu read. */
const MENU = await mockCatalog.getProductMenu();

const nav = vi.hoisted(() => ({ pathname: '/vi', search: '', push: vi.fn() }));

vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ push: nav.push, refresh: vi.fn() }),
}));

/**
 * The header's own behaviour, as opposed to the nav's: what it holds and in which order,
 * opening search and what that does to everything around it, and the cart icon.
 *
 * The nav must leave the accessibility tree while search is open, not merely fade.
 * A screen reader being read five links that are visually gone is the failure this
 * is here to stop, and it is invisible on screen (#74).
 */
const line = (id: string, quantity: number): CartLine => ({
  lineKey: id, productId: `p-${id}`, variantId: `v-${id}`, name: id, sku: id, unitPrice: 190_000,
  currency: 'VND', quantity, purchaseUnit: 'pair', lensLine: 'moisture', replacement: 'monthly',
  rx: { sameBothEyes: true, left: { sph: -1 }, right: { sph: -1 } },
});

describe('Header', () => {
  afterEach(() => {
    nav.pathname = '/vi';
    nav.search = '';
    useCartStore.setState({ lines: [] });
  });

  const icon = () => screen.getByRole('button', { name: viDict.common.search });
  const field = () => screen.queryByRole('searchbox', { name: viDict.common.search });
  const openSearch = async () => {
    await userEvent.click(icon());
    await screen.findByRole('searchbox', { name: viDict.common.search });
    await waitFor(() => expect(field()).toHaveFocus());
  };

  it.each([['desktop', true], ['mobile', false]])('on %s, closes the search box when the icon is pressed again with the field focused', async (_, desktop) => {
    atWidth(desktop);
    render(<Header locale="vi" dict={viDict} menu={MENU} />);
    await openSearch();

    await userEvent.click(icon());

    await waitFor(() => expect(field()).not.toBeInTheDocument());
    expect(icon()).toHaveAttribute('aria-expanded', 'false');
  });

  it('gives the keyboard back to the icon on Escape', async () => {
    render(<Header locale="vi" dict={viDict} menu={MENU} />);
    await openSearch();

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(icon()).toHaveFocus());
    expect(field()).not.toBeInTheDocument();
  });

  it('closes the search box on a press outside it', async () => {
    render(<><Header locale="vi" dict={viDict} menu={MENU} /><button type="button">outside</button></>);
    await openSearch();

    await userEvent.click(screen.getByRole('button', { name: 'outside' }));

    await waitFor(() => expect(field()).not.toBeInTheDocument());
  });

  it('closes the search box when a suggestion is followed', async () => {
    render(<Header locale="vi" dict={viDict} menu={MENU} />);
    await openSearch();

    await userEvent.click(screen.getByRole('link', { name: popularSearches.vi[0] }));

    await waitFor(() => expect(field()).not.toBeInTheDocument());
  });

  it('opens the search field focused, and closes it on Escape', async () => {
    render(<Header locale="vi" dict={viDict} menu={MENU} />);

    expect(screen.queryByRole('searchbox', { name: viDict.common.search })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    const input = await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(input).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('searchbox', { name: viDict.common.search })).not.toBeInTheDocument();
  });

  it('takes the nav out of the accessibility tree while search is open', async () => {
    render(<Header locale="vi" dict={viDict} menu={MENU} />);

    expect(screen.getByRole('link', { name: viDict.nav.about })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(screen.queryByRole('link', { name: viDict.nav.about })).not.toBeInTheDocument();
  });

  it('submits the typed words to the Search results listing (#259)', async () => {
    render(<Header locale="vi" dict={viDict} menu={MENU} />);
    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    const input = await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(input).toHaveAttribute('name', 'q');
    expect(input).toBeRequired();
    expect(screen.getByRole('search')).toHaveAttribute('action', '/vi/collection/all-lenses');
  });

  it.each(locales)('takes the logo to Home in %s (ADR-0033)', (locale) => {
    render(<Header locale={locale} dict={getDictionary(locale)} menu={MENU} />);

    // One logo per width.
    const logos = screen.getAllByRole('link', { name: 'Vivimoon' });
    expect(logos).toHaveLength(2);
    for (const logo of logos) {
      const href = logo.getAttribute('href');
      expect(href).toBe(homePath(locale));
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href!, { stripLocale: true }))).not.toBeNull();
    }
  });

  /**
   * One DOM serves both widths; each hides what it does not draw (the first logo and the menu
   * row are desktop only, the menu icon and the second logo mobile only). Dropping those from
   * this sequence gives 1440's logo, menu row, search, account, cart and 375's menu, search,
   * logo, account, cart, so keyboard and screen reader follow the drawn order at both widths.
   */
  it('lists the header controls so each width reads in its drawn order', () => {
    render(<Header locale="vi" dict={viDict} menu={MENU} />);

    const [desktopLogo, mobileLogo] = screen.getAllByRole('link', { name: 'Vivimoon' });
    const items = [
      desktopLogo,
      screen.getByRole('button', { name: viDict.common.menu }),
      screen.getByRole('navigation', { name: viDict.common.mainNav }),
      screen.getByRole('button', { name: viDict.common.search }),
      mobileLogo,
      screen.getByRole('button', { name: viDict.account.title }),
      screen.getByRole('link', { name: viDict.cart.title }),
    ];
    const inDocumentOrder = [...items].sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    expect(inDocumentOrder).toEqual(items);
  });

  it('holds no language switch and no favourites heart', () => {
    render(<Header locale="vi" dict={viDict} menu={MENU} />);

    for (const locale of locales) expect(screen.queryByRole('link', { name: locale })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: viDict.favorites.title })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: viDict.favorites.title })).not.toBeInTheDocument();
  });

  /** The account icon is a button on both widths (spec #343): one element serves both. */
  describe('the account icon', () => {
    beforeEach(() => {
      nav.push.mockReset();
      useAuthStore.setState({ isOpen: false });
    });
    afterEach(() => useSessionStore.setState({ user: null, status: 'unknown' }));

    const renderWith = (locale: (typeof locales)[number], status: SessionStatus) => {
      useSessionStore.setState({ status });
      const dict = getDictionary(locale);
      render(
        <>
          <Header locale={locale} dict={dict} menu={MENU} />
          <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />
        </>,
      );
      return dict;
    };

    it.each(locales)('opens the sign-in pop-up over the page when signed out, in %s', async (locale) => {
      const dict = renderWith(locale, 'anonymous');
      await userEvent.click(screen.getByRole('button', { name: dict.account.title }));
      const dialog = await screen.findByRole('dialog');
      expect(dialog).toHaveAccessibleName(dict.auth.signInTitle);
      expect(useAuthStore.getState().step).toBe('sign-in');
      expect(nav.push).not.toHaveBeenCalled();
    });

    it('does nothing while the session is still unknown', async () => {
      const dict = renderWith('vi', 'unknown');
      await userEvent.click(screen.getByRole('button', { name: dict.account.title }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(nav.push).not.toHaveBeenCalled();
    });

    it.each(locales)('opens the Account Menu, not the sign-in pop-up, when signed in, in %s', async (locale) => {
      // The menu reads the loyalty member part and the wallet; their contents are the menu's own test.
      vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ ok: false, error: { code: 'internal', message: '' } }))));
      useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: '0912345678' } });
      const dict = renderWith(locale, 'authenticated');
      await userEvent.click(screen.getByRole('button', { name: dict.account.title }));
      expect(await screen.findByRole('dialog')).toHaveAccessibleName(`${dict.accountMenu.greeting} Mai`);
      expect(useAuthStore.getState().isOpen).toBe(false);
      expect(nav.push).not.toHaveBeenCalled();
      vi.unstubAllGlobals();
    });
  });

  it.each(locales)('opens the cart page from the cart icon in %s', (locale) => {
    render(<Header locale={locale} dict={getDictionary(locale)} menu={MENU} />);

    const href = screen.getByRole('link', { name: getDictionary(locale).cart.title }).getAttribute('href');
    expect(href).toBe(`/${locale}/cart`);
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(href!, { stripLocale: true }))).not.toBeNull();
  });

  /** The fly-to-cart flight aims at these two (spec #326): exactly one of each, with or without a count. */
  describe.each([
    ['an empty cart', []],
    ['a filled cart', [line('a', 2), line('b', 1)]],
  ])('with %s', (_, lines) => {
    beforeEach(() => useCartStore.setState({ lines, hydrated: true }));

    it('resolves each cart handle to exactly one element, the icon being the cart link', () => {
      const { container } = render(<Header locale="vi" dict={viDict} menu={MENU} />);

      const icon = container.querySelectorAll(`[data-handle="${CART_ICON_HANDLE}"]`);
      const badge = container.querySelectorAll(`[data-handle="${CART_BADGE_HANDLE}"]`);
      expect(icon).toHaveLength(1);
      expect(badge).toHaveLength(1);
      expect(icon[0]).toBe(screen.getByRole('link', { name: viDict.cart.title }));
      expect(icon[0]).toContainElement(badge[0] as HTMLElement);
    });

    it("shows the cart's count on the badge, and hides it at zero while it stays in the document", () => {
      const { container } = render(<Header locale="vi" dict={viDict} menu={MENU} />);

      const badge = container.querySelector(`[data-handle="${CART_BADGE_HANDLE}"]`);
      const count = lines.reduce((sum, l) => sum + l.quantity, 0);
      expect(badge).toBeInTheDocument();
      if (count === 0) expect(badge).not.toBeVisible();
      else {
        expect(badge).toBeVisible();
        expect(badge).toHaveTextContent(String(count));
      }
    });
  });

  /** Owner's ruling of 20 Dec (spec #384): the line is in the cart at the tap; the badge's number waits for the flight. */
  it("keeps the badge on its number while a picture is in the air, and shows the cart's count once it lands", () => {
    useCartStore.setState({ lines: [line('a', 2), line('b', 1)], hydrated: true });
    useCartBadgeHold.setState({ held: 2 });
    const { container } = render(<Header locale="vi" dict={viDict} menu={MENU} />);
    const badge = () => container.querySelector(`[data-handle="${CART_BADGE_HANDLE}"]`);
    expect(badge()).toHaveTextContent('2');
    act(() => useCartBadgeHold.setState({ held: null }));
    expect(badge()).toHaveTextContent('3');
  });
});
