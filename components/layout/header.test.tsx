import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { CART_BADGE_HANDLE, CART_ICON_HANDLE, Header } from './header';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/lib/api/schemas/cart';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { homePath, locales } from '@/lib/i18n/config';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';

const nav = vi.hoisted(() => ({ pathname: '/vi', search: '' }));

vi.mock('next/navigation', () => ({
  usePathname: () => nav.pathname,
  useSearchParams: () => new URLSearchParams(nav.search),
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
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

  it('opens the search field focused, and closes it on Escape', async () => {
    render(<Header locale="vi" dict={viDict} />);

    expect(screen.queryByRole('searchbox', { name: viDict.common.search })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    const input = await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(input).toHaveFocus();

    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('searchbox', { name: viDict.common.search })).not.toBeInTheDocument();
  });

  it('takes the nav out of the accessibility tree while search is open', async () => {
    render(<Header locale="vi" dict={viDict} />);

    expect(screen.getByRole('link', { name: viDict.nav.about })).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(screen.queryByRole('link', { name: viDict.nav.about })).not.toBeInTheDocument();
  });

  it('submits the typed words to the Search results listing (#259)', async () => {
    render(<Header locale="vi" dict={viDict} />);
    await userEvent.click(screen.getByRole('button', { name: viDict.common.search }));

    const input = await screen.findByRole('searchbox', { name: viDict.common.search });
    expect(input).toHaveAttribute('name', 'q');
    expect(input).toBeRequired();
    expect(screen.getByRole('search')).toHaveAttribute('action', '/vi/collection/all-lenses');
  });

  it.each(locales)('takes the logo to Home in %s (ADR-0033)', (locale) => {
    render(<Header locale={locale} dict={getDictionary(locale)} />);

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
    render(<Header locale="vi" dict={viDict} />);

    const [desktopLogo, mobileLogo] = screen.getAllByRole('link', { name: 'Vivimoon' });
    const items = [
      desktopLogo,
      screen.getByRole('button', { name: viDict.common.menu }),
      screen.getByRole('navigation', { name: viDict.common.mainNav }),
      screen.getByRole('button', { name: viDict.common.search }),
      mobileLogo,
      screen.getByRole('link', { name: viDict.account.title }),
      screen.getByRole('link', { name: viDict.cart.title }),
    ];
    const inDocumentOrder = [...items].sort((a, b) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    expect(inDocumentOrder).toEqual(items);
  });

  it('holds no language switch and no favourites heart', () => {
    render(<Header locale="vi" dict={viDict} />);

    expect(screen.queryByRole('group', { name: viDict.common.language })).not.toBeInTheDocument();
    for (const locale of locales) expect(screen.queryByRole('link', { name: locale })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: viDict.favorites.title })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: viDict.favorites.title })).not.toBeInTheDocument();
  });

  it.each(locales)('opens the cart page from the cart icon in %s', (locale) => {
    render(<Header locale={locale} dict={getDictionary(locale)} />);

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
      const { container } = render(<Header locale="vi" dict={viDict} />);

      const icon = container.querySelectorAll(`[data-handle="${CART_ICON_HANDLE}"]`);
      const badge = container.querySelectorAll(`[data-handle="${CART_BADGE_HANDLE}"]`);
      expect(icon).toHaveLength(1);
      expect(badge).toHaveLength(1);
      expect(icon[0]).toBe(screen.getByRole('link', { name: viDict.cart.title }));
      expect(icon[0]).toContainElement(badge[0] as HTMLElement);
    });

    it("shows the cart's count on the badge, and hides it at zero while it stays in the document", () => {
      const { container } = render(<Header locale="vi" dict={viDict} />);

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
});
