import { afterEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MobileNav } from './mobile-nav';
import { vi as viDict } from '@/lib/i18n/dictionaries/vi';
import { LENS_FACETS, facetValueHref } from '@/lib/products/lens-facets';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { valueLabel } from './facet-value';
import { getNavItems } from './nav-items';

// The menu closes when the page changes under it, so it reads the path.
const nav = vi.hoisted(() => ({ pathname: '/vi/cart' }));
vi.mock('next/navigation', () => ({ usePathname: () => nav.pathname }));

/** A label may carry regex metacharacters — `14.0mm`, `Giá: thấp` — so it is matched literally. */
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * The drawer reads the same `getNavItems` source as the desktop nav, so the
 * structure can only diverge by someone flattening it here. That is exactly
 * what this pins on the surface a phone actually shows: the collections stay
 * behind Sản Phẩm, and every top-level item leads somewhere (#40, #72).
 */
describe('MobileNav', () => {
  afterEach(() => { nav.pathname = '/vi/cart'; });

  async function openDrawer() {
    render(<MobileNav locale="vi" dict={viDict} />);
    await userEvent.click(screen.getByRole('button', { name: viDict.common.menu }));
  }

  /** The Lens Facets sit behind the Sản phẩm row. */
  async function openProducts() {
    await openDrawer();
    await userEvent.click(await screen.findByRole('button', { name: viDict.nav.products }));
  }

  /**
   * The drawer offers the same four Lens Facets the desktop panel does, from the same
   * data (#87). There is no hover on touch, so a facet is a section to expand rather
   * than a row that only leads away — expansion is the whole interaction (#113).
   */
  it('shows one collapsed section per Lens Facet, and no values until asked', async () => {
    await openProducts();

    for (const facet of LENS_FACETS) {
      const trigger = await screen.findByRole('button', { name: viDict.nav.facets[facet.id] });
      expect(trigger).toHaveAttribute('aria-expanded', 'false');
    }

    // Collapsed is four rows — the drawer does not grow longer for the privilege.
    expect(LENS_FACETS).toHaveLength(4);
    expect(screen.queryByRole('link', { name: viDict.home.shopByFilter.colors.brown })).not.toBeInTheDocument();
    // The collections it used to list keep their routes but lose this entry (#114).
    expect(screen.queryByRole('link', { name: viDict.collection.newArrivals })).not.toBeInTheDocument();
  });

  it('reveals a facet\'s values when expanded and hides them again when collapsed', async () => {
    await openProducts();
    const trigger = await screen.findByRole('button', { name: viDict.nav.facets.expiry });

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: viDict.filters.replacements.monthly }))
      .toHaveAttribute('href', '/vi/collection/all-lenses?replacement=monthly');

    await userEvent.click(trigger);
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  /**
   * Every value the desktop panel offers is reachable here and opens the same place.
   * Walked from `LENS_FACETS` rather than spelled out, so a value added to the data
   * and forgotten in this drawer fails rather than passing unnoticed.
   */
  it('opens the catalog narrowed to every value, for every facet', async () => {
    await openProducts();

    for (const facet of LENS_FACETS) {
      await userEvent.click(await screen.findByRole('button', { name: viDict.nav.facets[facet.id] }));

      for (const value of facet.values) {
        expect(
          screen.getByRole('link', { name: new RegExp(escapeRegExp(valueLabel(value, viDict))) }),
          `no link for ${facet.id} value "${value.id}"`,
        ).toHaveAttribute('href', facetValueHref(value, 'vi'));
      }
    }
  });

  /**
   * A swatch is decoration; the colour's name is what carries it to a screen reader.
   * Không màu is among them — it is a value of this facet, not an absence of one.
   */
  it('names every colour, Không màu included, and leaves the swatches to the eye', async () => {
    await openProducts();
    await userEvent.click(await screen.findByRole('button', { name: viDict.nav.facets.color }));

    const clear = screen.getByRole('link', { name: viDict.home.shopByFilter.colors.clear });
    // Không màu keeps the homepage's own link, which selects the trong suốt Product
    // Line by absence of colour rather than by a colour set.
    expect(clear).toHaveAttribute('href', '/vi/collection/all-lenses?productLine=trongSuot');
    expect(screen.getByRole('link', { name: viDict.home.shopByFilter.colors.brown })).toBeInTheDocument();
    // The swatches sit inside the link and must not be read as part of its name.
    expect(clear.querySelector('[aria-hidden="true"]')).not.toBeNull();
  });

  it('opens a section from the keyboard', async () => {
    await openProducts();
    const trigger = await screen.findByRole('button', { name: viDict.nav.facets.accessories });

    trigger.focus();
    await userEvent.keyboard('{Enter}');

    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('link', { name: viDict.accessoryCategories['eye-drops'] }))
      .toHaveAttribute('href', '/vi/collection/accessories?category=eye-drops');
  });

  it('offers Chất liệu nowhere', async () => {
    await openProducts();

    expect(screen.queryByText('Chất liệu')).not.toBeInTheDocument();
  });

  it.each(locales)('shows the five entries of the menu definition, in order (%s)', async (locale) => {
    const dict = getDictionary(locale);
    render(<MobileNav locale={locale} dict={dict} />);
    await userEvent.click(screen.getByRole('button', { name: dict.common.menu }));
    const labels = getNavItems(dict, locale).map((item) => item.label);
    await screen.findByRole('link', { name: dict.nav.about });

    const shown = [...document.querySelectorAll('nav a, nav button')]
      .map((el) => el.textContent?.trim())
      .filter((text) => labels.includes(text!));
    expect(shown).toEqual(labels);
  });

  it.each(locales)('opens the four Lens Facets from Sản phẩm, then Xem tất cả to the whole product list (%s)', async (locale) => {
    const dict = getDictionary(locale);
    render(<MobileNav locale={locale} dict={dict} />);
    await userEvent.click(screen.getByRole('button', { name: dict.common.menu }));
    const products = await screen.findByRole('button', { name: dict.nav.products });
    expect(screen.queryByRole('button', { name: dict.nav.facets.color })).not.toBeInTheDocument();

    await userEvent.click(products);

    const rows = [...document.querySelectorAll('nav a, nav button')].map((el) => el.textContent?.trim());
    const facets = LENS_FACETS.map((facet) => dict.nav.facets[facet.id]);
    const start = rows.indexOf(facets[0]);
    expect(rows.slice(start, start + facets.length + 1)).toEqual([...facets, dict.nav.seeAll]);
    // The unfiltered product list; tests/nav-destinations.test.ts follows facetHrefs to a real route.
    expect(screen.getByRole('link', { name: dict.nav.seeAll })).toHaveAttribute('href', `/${locale}/collection/all-lenses`);
  });

  it('leads each plain entry of the menu definition to its page', async () => {
    await openDrawer();

    for (const item of getNavItems(viDict, 'vi')) {
      if (item.kind === 'link') expect(await screen.findByRole('link', { name: item.label })).toHaveAttribute('href', item.href);
    }
  });

  it('opens the two lookups from Tra cứu, which is not itself a link', async () => {
    await openDrawer();
    const lookup = getNavItems(viDict, 'vi').find((item) => item.id === 'lookup');
    if (lookup?.kind !== 'group') throw new Error('Tra cứu is not a group');

    expect(screen.queryByRole('link', { name: viDict.nav.lookup })).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: viDict.nav.lookup }));

    for (const child of lookup.items) {
      expect(screen.getByRole('link', { name: child.label })).toHaveAttribute('href', child.href);
    }
  });

  it.each(locales)('opens under the top bar and closes from the menu icon, which shows the X while open (%s)', async (locale) => {
    const dict = getDictionary(locale);
    render(<MobileNav locale={locale} dict={dict} />);
    const icon = screen.getByRole('button', { name: dict.common.menu });
    expect(icon).toHaveAttribute('aria-expanded', 'false');

    await userEvent.click(icon);
    expect(await screen.findByRole('dialog', { name: dict.common.menu })).toBeInTheDocument();
    expect(icon).toHaveAttribute('aria-expanded', 'true');
    expect(icon.querySelector('[data-icon="close"]')).not.toBeNull();

    await userEvent.click(icon);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(icon.querySelector('[data-icon="menu"]')).not.toBeNull();
  });

  it.each(locales)('holds no search field and no language switch (%s)', async (locale) => {
    const dict = getDictionary(locale);
    render(<MobileNav locale={locale} dict={dict} />);
    await userEvent.click(screen.getByRole('button', { name: dict.common.menu }));
    const menu = await screen.findByRole('dialog', { name: dict.common.menu });

    expect(within(menu).queryByRole('searchbox')).not.toBeInTheDocument();
    expect(within(menu).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(menu).queryByRole('group', { name: dict.common.language })).not.toBeInTheDocument();
    // Every link stays in the menu's own locale: none switches to another.
    for (const link of within(menu).getAllByRole('link')) expect(link.getAttribute('href')).toMatch(new RegExp(`^/${locale}/`));
  });

  it('only opens and closes Sản phẩm and Tra cứu, and keeps one of them open at a time', async () => {
    await openDrawer();
    const products = await screen.findByRole('button', { name: viDict.nav.products });
    const lookup = screen.getByRole('button', { name: viDict.nav.lookup });
    expect(screen.queryByRole('link', { name: viDict.nav.products })).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: viDict.nav.lookup })).not.toBeInTheDocument();

    await userEvent.click(products);
    expect(products).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(lookup);
    expect(lookup).toHaveAttribute('aria-expanded', 'true');
    expect(products).toHaveAttribute('aria-expanded', 'false');
    // Still open: neither tap went anywhere.
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });

  it('keeps one Lens Facet open at a time', async () => {
    await openProducts();
    const facets = LENS_FACETS.map((facet) => screen.getByRole('button', { name: viDict.nav.facets[facet.id] }));

    for (const [i, trigger] of facets.entries()) {
      await userEvent.click(trigger);
      facets.forEach((other, j) => expect(other).toHaveAttribute('aria-expanded', String(i === j)));
    }
  });

  /** One of each kind of link the menu holds: a plain row, a facet value, Xem tất cả and a lookup. */
  it.each([
    ['a plain row', async () => screen.getByRole('link', { name: viDict.nav.about })],
    ['a facet value', async () => {
      await userEvent.click(screen.getByRole('button', { name: viDict.nav.products }));
      await userEvent.click(screen.getByRole('button', { name: viDict.nav.facets.expiry }));
      return screen.getByRole('link', { name: viDict.filters.replacements.monthly });
    }],
    ['Xem tất cả', async () => {
      await userEvent.click(screen.getByRole('button', { name: viDict.nav.products }));
      return screen.getByRole('link', { name: viDict.nav.seeAll });
    }],
    ['a lookup', async () => {
      await userEvent.click(screen.getByRole('button', { name: viDict.nav.lookup }));
      return screen.getByRole('link', { name: viDict.nav.orderTracking });
    }],
  ])('closes when %s is followed', async (_, find) => {
    await openDrawer();
    const link = await find();
    link.addEventListener('click', (event) => event.preventDefault()); // jsdom has no page to go to

    await userEvent.click(link);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('closes when the page changes under it, as when the top bar\'s cart is followed', async () => {
    const { rerender } = render(<MobileNav locale="vi" dict={viDict} />);
    await userEvent.click(screen.getByRole('button', { name: viDict.common.menu }));
    expect(await screen.findByRole('dialog')).toBeInTheDocument();

    nav.pathname = '/vi/account';
    rerender(<MobileNav locale="vi" dict={viDict} />);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('moves focus into the menu when it opens and back to the menu icon when it closes', async () => {
    await openDrawer();
    const menu = await screen.findByRole('dialog');
    await waitFor(() => expect(menu.contains(document.activeElement)).toBe(true));

    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('button', { name: viDict.common.menu })).toHaveFocus();
  });

  it('offers a close button inside the menu for screen readers, since the icon outside it is hidden from them while open', async () => {
    await openDrawer();
    const menu = await screen.findByRole('dialog');

    await userEvent.click(within(menu).getByRole('button', { name: viDict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });
});
