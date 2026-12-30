import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProductCard } from './product-card';
import { CollectionCarousel } from './collection-carousel';
import { useCartStore } from '@/features/cart/cart-store';
import { useCartBadgeHold } from '@/features/cart/fly-to-cart';
import { useSessionStore } from '@/features/session/session-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { specLine } from '@/lib/products/plp-card';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { atWidth } from '@/tests/at-width';
import { endFlights, flight, startFlights } from '@/tests/flight';
import { resetToasts, toasts } from '@/tests/toasts';
import type { Product } from '@/lib/types';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
  usePathname: () => '/en/collection/all-lenses',
}));

/** Mocha Brown as the frames draw it: Cho mắt thở, 6 tháng, GDIA 13.1, Đã bán 3,2k, 95.000₫. */
const product: Product = {
  id: 'p1', slug: 'mocha-brown', name: 'Mocha Brown', brandId: 'v', brandName: 'Vivimoon',
  productLine: 'coMau', replacement: 'sixMonth', description: '', images: ['/a.jpg', '/b.jpg', '/c.jpg'], badges: [],
  cardPrice: { price: 95_000, currency: 'VND' },
  specs: { material: 'Silicone Hydrogel', waterContent: '', baseCurve: '', diameter: '14.2mm', graphicDiameter: '13.1mm', origin: '' },
  requiresRx: true,
  powers: [0, -0.5, -1, -2.5, -3].map((sph) => ({ sph, available: true })),
  variants: [{ id: 'v1', sku: 'MB-1', price: 95_000, currency: 'VND', stock: 9 }],
  rating: 4.9, reviewCount: 3, soldCount: 3200,
  comfort: { wearHours: 12, sensitiveEyes: true },
} as Product;

const onSelect = vi.fn();
const renderCard = (locale: Locale = 'en') =>
  render(<ProductCard product={product} locale={locale} dict={getDictionary(locale)} onSelect={onSelect} />);
const open = (locale: Locale = 'en') =>
  userEvent.click(screen.getByRole('button', { name: `${getDictionary(locale).common.addToCart} ${product.name}` }));
const quickAdd = (locale: Locale = 'en') => screen.getByRole('dialog', { name: getDictionary(locale).quickAdd.title });
/** Chooses one power, by its chip, in the open quick-add's grid of this name. */
const pick = (grid: string, power: string) =>
  userEvent.click(within(within(quickAdd()).getByRole('group', { name: grid })).getByRole('button', { name: power }));
const gone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

beforeEach(() => {
  resetToasts();
  localStorage.clear();
  push.mockClear();
  onSelect.mockClear();
  useCartStore.setState({ lines: [], hydrated: true, buyNowLine: null });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  vi.stubGlobal('fetch', vi.fn(() => new Promise(() => {})));
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe.each([
  ['mobile', false],
  ['desktop', true],
] as const)('quick-add on %s, opened from a product card (spec #384)', (width, desktop) => {
  beforeEach(() => atWidth(desktop));
  const dict = getDictionary('en');

  it.each(locales)('is titled "Xem nhanh sản phẩm" in %s', async (locale) => {
    renderCard(locale);
    await open(locale);
    const title = getDictionary(locale).quickAdd.title;
    expect(title.trim()).not.toBe('');
    expect(quickAdd(locale)).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: title })).toBeInTheDocument();
  });

  it.each(['hover', 'keyboard focus'])('Escape closes only the power hint opened by %s, then the pop-up', async (how) => {
    renderCard();
    await open();
    const button = within(quickAdd()).getByRole('button', { name: dict.rx.hint.title });
    if (how === 'hover') await userEvent.hover(button);
    else act(() => button.focus());
    expect(await screen.findByRole('tooltip')).toBeInTheDocument();

    await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('tooltip')).not.toBeInTheDocument());
    expect(quickAdd()).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    await gone();
  });

  it("sends the list's select_item as it opens", async () => {
    renderCard();
    await open();
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('shows the name, the price per lens and the spec line, and no rating or comfort tag', async () => {
    renderCard();
    await open();
    const body = within(quickAdd());
    expect(body.getByText(product.name)).toBeInTheDocument();
    expect(body.getByText('95.000₫')).toBeInTheDocument();
    expect(body.getByText(dict.pdp.perUnit.single)).toBeInTheDocument();
    // The card's spec line, then "Đã bán {n}".
    expect(body.getByText(`${specLine(product, dict)} • 3.2k sold`)).toBeInTheDocument();
    expect(body.queryByText('4.9')).not.toBeInTheDocument();
    expect(body.queryByRole('img', { name: /Rating|Đánh giá/ })).not.toBeInTheDocument();
    expect(body.queryByText(/12h/)).not.toBeInTheDocument();
    expect(body.getByRole('button', { name: dict.pdp.unitOptions.pair })).toHaveAttribute('aria-pressed', 'true');
    expect(body.getByText(dict.pdp.quantityOf.pair)).toBeInTheDocument();
  });

  it('adds the line at the tap, closes and opens no drawer', async () => {
    renderCard();
    await open();
    await pick(dict.rx.leftGrid, '2.5');
    await pick(dict.rx.rightGrid, '0');
    await userEvent.click(within(quickAdd()).getByRole('button', { name: dict.common.addToCart }));
    expect(useCartStore.getState().lines).toEqual([
      expect.objectContaining({ variantId: 'v1', purchaseUnit: 'pair', rx: { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: 0 } } }),
    ]);
    await gone();
    // Nothing can fly here (no cart icon), so the badge and the toast show at once.
    expect(toasts()).toEqual([{ tone: 'success', message: 'Added Mocha Brown (L 2.5 · R 0) to your cart' }]);
  });

  it.each(['addToCart', 'buyNow'] as const)('stays open and asks for the powers when "%s" is pressed with none chosen', async (name) => {
    renderCard();
    await open();
    expect(within(quickAdd()).queryAllByRole('button', { pressed: true }).map((b) => b.textContent)).not.toContain('0');
    await userEvent.click(within(quickAdd()).getByRole('button', { name: dict.common[name] }));
    expect(toasts()).toEqual([{ tone: 'neutral', message: dict.pdp.needsRx }]);
    expect(quickAdd()).not.toHaveAttribute('data-closed');
    expect(useCartStore.getState()).toMatchObject({ lines: [], buyNowLine: null });
    expect(push).not.toHaveBeenCalled();
  });

  const detailsName = dict.collection.card.details;
  it(`follows "${detailsName}" to the product page and closes`, async () => {
    renderCard();
    await open();
    const link = within(quickAdd()).getByRole('link', { name: detailsName });
    const href = link.getAttribute('href')!;
    expect(href).toBe(`/en/product/${product.slug}`);
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).not.toBeNull();
    await userEvent.click(link);
    await gone();
  });

  describe('with a cart icon to fly to', () => {
    beforeEach(startFlights);
    afterEach(endFlights);

    it('toasts the added lens once, when its picture has landed', async () => {
      renderCard();
      await open();
      await pick(dict.rx.leftGrid, '0');
      await pick(dict.rx.rightGrid, '0');
      await userEvent.click(within(quickAdd()).getByRole('button', { name: dict.common.addToCart }));
      await gone();
      expect(flight.animate).toHaveBeenCalled();
      // From quick-add's own picture: the gallery's on desktop, the small one beside the name on a phone.
      expect((flight.animate.mock.contexts[1] as HTMLElement).getAttribute('sizes')).toBe(desktop ? '400px' : '88px');
      expect(toasts()).toEqual([]);
      flight.land();
      await waitFor(() => expect(toasts()).toEqual([{ tone: 'success', message: 'Added Mocha Brown (L 0 · R 0) to your cart' }]));
      expect(useCartBadgeHold.getState().held).toBeNull();
    });

    it.each(['pair', 'single'] as const)('follows "Mua ngay" to checkout with that %s only: the cart as it was, closed, no flight, no toast', async (unit) => {
      const inCart = { lineKey: 'k1', productId: 'p1', variantId: 'v9', name: 'Aqua', sku: 'S', unitPrice: 1, currency: 'VND' as const, quantity: 2 };
      useCartStore.setState({ lines: [inCart] });
      renderCard();
      await open();
      await userEvent.click(within(quickAdd()).getByRole('button', { name: dict.pdp.unitOptions[unit] }));
      await pick(unit === 'pair' ? dict.rx.leftGrid : dict.rx.power, '2.5');
      if (unit === 'pair') await pick(dict.rx.rightGrid, '0');
      await userEvent.click(within(quickAdd()).getByRole('button', { name: dict.common.buyNow }));
      expect(push.mock.calls).toEqual([['/en/checkout']]);
      expect(useCartStore.getState().buyNowLine).toMatchObject({
        variantId: 'v1', quantity: 1, purchaseUnit: unit,
        rx: unit === 'pair' ? { left: { sph: -2.5 }, right: { sph: 0 } } : { sph: -2.5 },
      });
      expect(useCartStore.getState().lines).toEqual([inCart]);
      await gone();
      expect(flight.animate).not.toHaveBeenCalled();
      expect(toasts()).toEqual([]);
    });
  });

  it('closes on Escape, adds nothing and gives focus back to the card button', async () => {
    renderCard();
    await open();
    await userEvent.keyboard('{Escape}');
    await gone();
    expect(useCartStore.getState().lines).toEqual([]);
    await waitFor(() => expect(screen.getByRole('button', { name: `${dict.common.addToCart} ${product.name}` })).toHaveFocus());
  });
});

describe('quick-add on desktop (1095:20870)', () => {
  beforeEach(() => atWidth(true));
  const dict = getDictionary('en');

  it('is the kit Dialog, with "Mua ngay" then "Thêm vào giỏ" and the "Chi tiết" link, and a labelled close button', async () => {
    renderCard();
    await open();
    expect(quickAdd()).toHaveAttribute('data-slot', 'dialog-content');
    const row = within(quickAdd()).getByRole('button', { name: dict.common.buyNow }).parentElement!;
    expect(Array.from(row.children, (button) => button.textContent)).toEqual([dict.common.buyNow, dict.common.addToCart]);
    expect(within(quickAdd()).getAllByRole('link').map((link) => link.textContent)).toEqual([dict.collection.card.details]);
    await userEvent.click(within(quickAdd()).getByRole('button', { name: dict.common.close }));
    await gone();
  });

  it('pages the gallery with the arrows and the thumbnails', async () => {
    renderCard();
    await open();
    const main = () => within(quickAdd()).getByRole('img', { name: product.name }).getAttribute('src');
    const thumbs = within(quickAdd()).getAllByRole('button', { name: new RegExp(`^${dict.common.image} `) });
    expect(thumbs).toHaveLength(product.images.length);
    expect(main()).toContain(encodeURIComponent('/a.jpg'));
    await userEvent.click(screen.getByRole('button', { name: dict.common.next }));
    expect(main()).toContain(encodeURIComponent('/b.jpg'));
    await userEvent.click(screen.getByRole('button', { name: dict.common.previous }));
    await userEvent.click(screen.getByRole('button', { name: dict.common.previous }));
    expect(main()).toContain(encodeURIComponent('/c.jpg'));
    await userEvent.click(thumbs[1]);
    expect(main()).toContain(encodeURIComponent('/b.jpg'));
    expect(thumbs[1]).toHaveAttribute('aria-pressed', 'true');
    // One set: pressing the chosen picture keeps it, and the arrow keys move along the pictures.
    await userEvent.click(thumbs[1]);
    expect(main()).toContain(encodeURIComponent('/b.jpg'));
    expect(within(quickAdd()).getByRole('group', { name: dict.common.image })).toContainElement(thumbs[0]);
    await userEvent.keyboard('{ArrowRight}{Enter}');
    expect(thumbs[2]).toHaveFocus();
    expect(main()).toContain(encodeURIComponent('/c.jpg'));
  });
});

describe('quick-add on mobile (1127:1444)', () => {
  beforeEach(() => atWidth(false));
  const dict = getDictionary('en');

  it('is the kit Drawer with "Mua ngay" and "Thêm vào giỏ"', async () => {
    renderCard();
    await open();
    expect(quickAdd()).toHaveAttribute('data-slot', 'drawer-content');
    // Pinned to the bottom of the scrolling body.
    expect(within(quickAdd()).getByRole('button', { name: dict.common.buyNow }).parentElement).toHaveClass('sticky', 'bottom-0');
    expect(within(quickAdd()).getByRole('button', { name: dict.common.addToCart })).toBeInTheDocument();
  });
});

describe.each([
  ['mobile', false, 'drawer-content'],
  ['desktop', true, 'dialog-content'],
] as const)('quick-add on %s, opened from the cart\'s product rows (spec #384)', (_width, desktop, slot) => {
  beforeEach(() => atWidth(desktop));
  const dict = getDictionary('en');

  it('is the same quick-add as the product card opens', async () => {
    render(
      <CollectionCarousel title={dict.cart.addMoreForFreeship} products={[product]} locale="en" dict={dict} />,
    );
    await open();
    expect(quickAdd()).toHaveAttribute('data-slot', slot);
    expect(within(quickAdd()).getByText(`${specLine(product, dict)} • 3.2k sold`)).toBeInTheDocument();
    expect(within(quickAdd()).getByRole('button', { name: dict.common.addToCart })).toBeInTheDocument();
  });
});
