import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MegaNav } from './mega-nav';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { LENS_FACETS, facetDestinations, facetValueHref } from '@/lib/products/lens-facets';
import { getNavItems } from './nav-items';
import { valueLabel } from './facet-value';

const FACETS = viDict.nav.facets;
/** Opens Sản Phẩm and hands back the panel's own first value. */
async function openProducts() {
  render(<MegaNav locale="vi" dict={viDict} />);
  await userEvent.click(screen.getByRole('button', { name: viDict.nav.products }));
  return screen.findByRole('link', { name: viDict.home.shopByFilter.colors.brown });
}

const pathname = vi.hoisted(() => ({ current: '/vi' }));
vi.mock('next/navigation', () => ({ usePathname: () => pathname.current }));

/**
 * The decision here would regress silently and look fine on screen: the five
 * collections live *under* Sản Phẩm rather than in the top row, so a flattening
 * refactor would still render five links and pass a naive check.
 *
 * Every item is navigable now — #42 gave Kiến thức a route and #72 gave Hỗ trợ
 * one, which emptied the inert `text` variant and retired it. What stops a nav
 * item pointing at a route nobody built is `tests/nav-destinations.test.ts`.
 */
describe('MegaNav', () => {
  it('shows Màu sắc\'s values the moment it opens', async () => {
    await openProducts();

    // Every Lens Facet is offered, in the drawn order...
    const names = LENS_FACETS.map((facet) => FACETS[facet.id]);
    const offered = screen.getAllByRole('link').map((link) => link.textContent).filter((text) => names.includes(text!));
    expect(offered).toEqual(names);
    // ...and one of them is already showing, because a panel that waits to be
    // aimed at is useless before you aim.
    expect(screen.getByRole('link', { name: viDict.home.shopByFilter.colors.clear })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: viDict.filters.replacements.daily })).not.toBeInTheDocument();
  });

  it('swaps the values beside a facet you hover', async () => {
    await openProducts();

    await userEvent.hover(screen.getByRole('link', { name: FACETS.diameter }));

    expect(await screen.findByRole('link', { name: '13.0 - 13.5' })).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: viDict.home.shopByFilter.colors.brown })).not.toBeInTheDocument();
  });

  /**
   * One DOM serves both input modes, so arrowing must do what hovering does. A separate
   * flattened structure for keyboard users was rejected as two things that can drift.
   */
  it('moves between facets with the arrow keys, swapping as it goes', async () => {
    await openProducts();

    screen.getByRole('link', { name: FACETS.color }).focus();
    await userEvent.keyboard('{ArrowDown}');

    expect(screen.getByRole('link', { name: FACETS.expiry })).toHaveFocus();
    expect(await screen.findByRole('link', { name: viDict.filters.replacements.daily })).toBeInTheDocument();

    await userEvent.keyboard('{ArrowUp}');
    expect(screen.getByRole('link', { name: FACETS.color })).toHaveFocus();
    expect(await screen.findByRole('link', { name: viDict.home.shopByFilter.colors.brown })).toBeInTheDocument();
  });

  it('says which facet is showing rather than only colouring it', async () => {
    await openProducts();

    expect(screen.getByRole('link', { name: FACETS.color })).toHaveAttribute('aria-current', 'true');
    expect(screen.getByRole('link', { name: FACETS.accessories })).not.toHaveAttribute('aria-current');
  });

  it('offers Chất liệu nowhere', async () => {
    await openProducts();

    expect(screen.queryByText('Chất liệu')).not.toBeInTheDocument();
  });

  /** A Lens Facet is a way in, not a selection: its name opens the whole list, with no fragment. */
  it('points the name of every Lens Facet at the unfiltered product list', async () => {
    await openProducts();

    for (const facet of LENS_FACETS) {
      expect(screen.getByRole('link', { name: FACETS[facet.id] })).toHaveAttribute('href', '/vi/collection/all-lenses');
    }
  });

  it('offers every value of every Lens Facet, each opening its own page', async () => {
    await openProducts();

    for (const facet of LENS_FACETS) {
      await userEvent.hover(screen.getByRole('link', { name: FACETS[facet.id] }));
      for (const value of facet.values) {
        expect(await screen.findByRole('link', { name: valueLabel(value, viDict) }), `${facet.id}/${value.id}`)
          .toHaveAttribute('href', facetValueHref(value, 'vi'));
      }
    }
  });

  it('lets the keyboard reach the values of the facet it is on', async () => {
    await openProducts();

    screen.getByRole('link', { name: FACETS.color }).focus();
    // One stop for the whole column — Tab leaves it for the values, rather than
    // walking the other three facets first.
    await userEvent.tab();

    expect(screen.getByRole('link', { name: viDict.home.shopByFilter.colors.brown })).toHaveFocus();
  });

  it('shows the five entries of the menu definition, in order', () => {
    render(<MegaNav locale="vi" dict={viDict} />);
    const labels = getNavItems(viDict, 'vi').map((item) => item.label);

    const shown = [...document.querySelectorAll('a, button')].map((el) => el.textContent?.trim());
    expect(shown).toEqual(labels);
    expect(labels).toEqual(['Về Vivimoon', 'Sản phẩm', 'Kiến thức', 'Hỗ trợ', 'Tra cứu']);
  });

  it('leads each plain entry to its page', () => {
    render(<MegaNav locale="vi" dict={viDict} />);

    for (const item of getNavItems(viDict, 'vi')) {
      if (item.kind === 'link') expect(screen.getByRole('link', { name: item.label })).toHaveAttribute('href', item.href);
    }
  });

  it('opens the two lookups from Tra cứu, which is not itself a link', async () => {
    render(<MegaNav locale="vi" dict={viDict} />);
    const lookup = getNavItems(viDict, 'vi').find((item) => item.id === 'lookup');
    if (lookup?.kind !== 'group') throw new Error('Tra cứu is not a group');

    expect(screen.queryByRole('link', { name: viDict.nav.lookup })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: viDict.nav.lookup }));

    for (const child of lookup.items) {
      expect(await screen.findByRole('link', { name: child.label })).toHaveAttribute('href', child.href);
    }
    expect(lookup.items.map((child) => child.href)).toEqual(['/vi/loyalty', '/vi/orders/track']);
  });

  /**
   * The underline says where you are. Its hard case is Sản Phẩm, which is not a
   * route of its own: browsing a collection has to light up the trigger, or the
   * row marks nothing at all for five of the storefront's pages (#74).
   */
  describe('the current-route indicator', () => {
    afterEach(() => {
      pathname.current = '/vi';
    });

    it('marks the top-level item you are on', () => {
      pathname.current = '/vi/articles';
      render(<MegaNav locale="vi" dict={viDict} />);

      expect(screen.getByRole('link', { name: viDict.nav.knowledge })).toHaveAttribute('aria-current', 'page');
      expect(screen.getByRole('link', { name: viDict.nav.about })).not.toHaveAttribute('aria-current');
    });

    // What it leads to: the whole catalog and the accessory page, by way of its Lens Facets.
    it.each(facetDestinations('vi'))(
      'marks Sản Phẩm while you are inside %s',
      (path) => {
        pathname.current = path;
        render(<MegaNav locale="vi" dict={viDict} />);

        expect(screen.getByRole('button', { name: viDict.nav.products })).toHaveAttribute('aria-current', 'true');
      }
    );

    it('marks nothing on a page with no nav entry', () => {
      pathname.current = '/vi/cart';
      render(<MegaNav locale="vi" dict={viDict} />);

      for (const link of screen.getAllByRole('link')) {
        expect(link).not.toHaveAttribute('aria-current');
      }
      expect(screen.getByRole('button', { name: viDict.nav.products })).not.toHaveAttribute('aria-current');
    });
  });
});
