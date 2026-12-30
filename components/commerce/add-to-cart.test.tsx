import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { MAX_LINE_QUANTITY } from '@/lib/api/schemas/cart';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddToCart } from './add-to-cart';
import { PLACEMENTS, type BuyBoxPlacement } from './rx-selector';
import { useCartStore } from '@/features/cart/cart-store';
import { useSessionStore } from '@/features/session/session-store';
import { GUEST_RX_KEY, useGuestRxStore } from '@/features/session/default-rx';
import { useCartBadgeHold } from '@/features/cart/fly-to-cart';
import { chipPower } from '@/lib/products/rx-ranges';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales, type Locale } from '@/lib/i18n/config';
import { track } from '@/lib/analytics/analytics';
import { endFlights, flight, startFlights } from '@/tests/flight';
import { resetToasts, toasts } from '@/tests/toasts';
import type { Product } from '@/lib/types';

const push = vi.fn();
vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh: vi.fn() }),
}));
vi.mock('@/lib/analytics/analytics', () => ({ track: vi.fn() }));

const dict = getDictionary('en');

/** The read's powers, in order; -3.5 cannot be bought now. */
const POWERS = [
  { sph: 0, available: true },
  { sph: -0.5, available: true },
  { sph: -1.25, available: true },
  { sph: -2.5, available: true },
  { sph: -3, available: true },
  { sph: -3.5, available: false },
  { sph: -8, available: true },
];

function makeProduct(overrides: Partial<Product> = {}): Product {
  return {
    id: 'p1', slug: 'hazel', name: 'Hazel', brandId: 'v', brandName: 'Vivimoon',
    productLine: 'trongSuot', replacement: 'monthly', description: '', images: ['/a.jpg'], badges: [],
    specs: { material: '', waterContent: '', baseCurve: '', diameter: '', origin: '' },
    requiresRx: true,
    powers: POWERS,
    variants: [
      { id: 'v1', sku: 'H-BR-10', price: 110_000, compareAtPrice: 150_000, currency: 'VND', stock: 9 },
      { id: 'v2', sku: 'H-BR-20', price: 90_000, currency: 'VND', stock: 9 },
    ],
    rating: 4, reviewCount: 0,
    ...overrides,
  };
}

const renderBox = (product = makeProduct(), placement: BuyBoxPlacement = 'page') =>
  render(<AddToCart product={product} locale="en" dict={dict} placement={placement} />);
const unitButton = (unit: 'single' | 'pair') => screen.getByRole('button', { name: dict.pdp.unitOptions[unit] });
const grid = (name: string) => within(screen.getByRole('group', { name }));
const chip = (gridName: string, label: string) => grid(gridName).getByRole('button', { name: label });
const picked = (gridName: string) =>
  grid(gridName).getAllByRole('button').filter((b) => b.getAttribute('aria-pressed') === 'true').map((b) => b.textContent);
/** Chooses a pair's two powers, 0 and 0 unless told. */
const pickPair = async (left = '0', right = '0') => {
  await userEvent.click(chip(dict.rx.leftGrid, left));
  await userEvent.click(chip(dict.rx.rightGrid, right));
};
const addButton = () => screen.getByRole('button', { name: dict.common.addToCart });
const buyNowButton = () => screen.getByRole('button', { name: dict.common.buyNow });

beforeEach(() => {
  resetToasts();
  localStorage.clear();
  push.mockClear();
  vi.mocked(track).mockClear();
  useCartStore.setState({ lines: [], hydrated: false, buyNowLine: null });
  useSessionStore.setState({ user: null, status: 'unknown' });
  useGuestRxStore.setState({ rx: null, loaded: false });
});

/** The lens as `view_item` names it: no SKU, for nobody picked a variant, and the price shown, not the cheapest variant's. */
const VIEWED = { item_id: 'p1', item_name: 'Hazel', item_brand: 'Vivimoon', item_category: 'trongSuot', price: 110_000, quantity: 1 };

describe('AddToCart — the unit switch and the chips (spec #384)', () => {
  it('reads "Mua theo đôi" then "Mua theo chiếc", with the pair chosen at first', () => {
    renderBox();
    const units = within(screen.getByRole('group', { name: dict.pdp.buyAs })).getAllByRole('button');
    expect(units.map((b) => b.textContent)).toEqual([dict.pdp.unitOptions.pair, dict.pdp.unitOptions.single]);
    expect(unitButton('pair')).toHaveAttribute('aria-pressed', 'true');
  });

  it('shows a grid per eye for a pair and one "Độ cận" grid for one lens, each a chip per power of the read', async () => {
    renderBox();
    const labels = POWERS.map((p) => chipPower(p.sph));
    expect(grid(dict.rx.leftGrid).getAllByRole('button').map((b) => b.textContent)).toEqual(labels);
    expect(grid(dict.rx.rightGrid).getAllByRole('button').map((b) => b.textContent)).toEqual(labels);
    expect(screen.queryByRole('group', { name: dict.rx.power })).not.toBeInTheDocument();

    await userEvent.click(unitButton('single'));
    expect(grid(dict.rx.power).getAllByRole('button').map((b) => b.textContent)).toEqual(labels);
    expect(screen.queryByRole('group', { name: dict.rx.leftGrid })).not.toBeInTheDocument();
  });

  it('writes each power as its magnitude, a whole one with ".0"', () => {
    renderBox();
    expect(chip(dict.rx.leftGrid, '1.25')).toBeInTheDocument();
    expect(chip(dict.rx.leftGrid, '8.0')).toBeInTheDocument();
    expect(grid(dict.rx.leftGrid).queryByRole('button', { name: /-|\.00|\.50/ })).not.toBeInTheDocument();
  });

  it('draws a power that cannot be bought as a disabled chip that cannot be picked', async () => {
    renderBox();
    expect(chip(dict.rx.leftGrid, '3.5')).toBeDisabled();
    await userEvent.click(chip(dict.rx.leftGrid, '3.5'));
    expect(picked(dict.rx.leftGrid)).toEqual([]);
  });

  it('moves along a grid by arrow keys, past the powers that cannot be bought, and picks with Enter or Space', async () => {
    renderBox(makeProduct({ powers: POWERS.map((p, i) => ({ ...p, available: i !== 1 })) }));
    const chips = grid(dict.rx.leftGrid).getAllByRole('button');
    await userEvent.click(chips[0]);
    await userEvent.keyboard('{ArrowRight}');
    expect(chips[2]).toHaveFocus();
    expect(picked(dict.rx.leftGrid)).toEqual([chips[0].textContent]);
    await userEvent.keyboard('{Enter}');
    expect(picked(dict.rx.leftGrid)).toEqual([chips[2].textContent]);
    await userEvent.keyboard('{ArrowLeft}[Space]');
    expect(picked(dict.rx.leftGrid)).toEqual([chips[0].textContent]);
  });

  it('keeps the chosen unit and power when they are pressed again', async () => {
    renderBox();
    await userEvent.click(chip(dict.rx.leftGrid, '2.5'));
    await userEvent.click(chip(dict.rx.leftGrid, '2.5'));
    expect(picked(dict.rx.leftGrid)).toEqual(['2.5']);
    await userEvent.click(unitButton('pair'));
    expect(unitButton('pair')).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('group', { name: dict.rx.rightGrid })).toBeInTheDocument();
  });

  it('picks each eye on its own', async () => {
    renderBox();
    await userEvent.click(chip(dict.rx.leftGrid, '2.5'));
    await userEvent.click(chip(dict.rx.rightGrid, '3.0'));
    expect(picked(dict.rx.leftGrid)).toEqual(['2.5']);
    expect(picked(dict.rx.rightGrid)).toEqual(['3.0']);
  });

  it('keeps the left power when switching unit', async () => {
    renderBox();
    await userEvent.click(chip(dict.rx.leftGrid, '2.5'));
    await userEvent.click(unitButton('single'));
    expect(picked(dict.rx.power)).toEqual(['2.5']);
    await userEvent.click(chip(dict.rx.power, '1.25'));
    await userEvent.click(unitButton('pair'));
    expect(picked(dict.rx.leftGrid)).toEqual(['1.25']);
  });

  it('leaves the right eye of a pair alone when the one lens\'s power is chosen', async () => {
    renderBox();
    await userEvent.click(unitButton('single'));
    await userEvent.click(chip(dict.rx.power, '1.25'));
    await userEvent.click(unitButton('pair'));
    expect(picked(dict.rx.leftGrid)).toEqual(['1.25']);
    expect(picked(dict.rx.rightGrid)).toEqual([]);
  });

  it('has no dropdowns, no "same as left eye", no colour selector, no expiry row and no stock line', () => {
    renderBox(makeProduct({ variants: [{ id: 'v1', sku: 'A', color: '#a52', colorLabel: 'Brown', price: 110_000, currency: 'VND', stock: 9 }] }));
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
    expect(screen.queryByText('Brown')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Brown' })).not.toBeInTheDocument();
    expect(screen.queryByText(dict.filters.replacement)).not.toBeInTheDocument();
    expect(screen.queryByText(dict.filters.replacements.monthly)).not.toBeInTheDocument();
    expect(screen.queryByText(/left$/)).not.toBeInTheDocument();
    expect(screen.queryByRole('link')).not.toBeInTheDocument();
  });

  it('disables every chip and both buttons when no power is on offer', () => {
    renderBox(makeProduct({ powers: POWERS.map((p) => ({ ...p, available: false })) }));
    for (const b of grid(dict.rx.leftGrid).getAllByRole('button')) expect(b).toBeDisabled();
    expect(addButton()).toBeDisabled();
    expect(buyNowButton()).toBeDisabled();
  });
});

describe('AddToCart — the starting powers (spec #384, designer answer 18)', () => {
  it('starts with no chip pressed in either grid, nor in the one grid, with no Default Rx', async () => {
    renderBox();
    expect(picked(dict.rx.leftGrid)).toEqual([]);
    expect(picked(dict.rx.rightGrid)).toEqual([]);
    await userEvent.click(unitButton('single'));
    expect(picked(dict.rx.power)).toEqual([]);
  });

  it('starts an eye whose saved power is 0 with nothing chosen: 0 means none is saved', () => {
    useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: 0, right: -3 } });
    renderBox();
    expect(picked(dict.rx.leftGrid)).toEqual([]);
    expect(picked(dict.rx.rightGrid)).toEqual(['3.0']);
  });

  it("starts each eye on a member's saved power when the lens offers it, on the pair", () => {
    useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: -2.5, right: -2.5 } });
    renderBox();
    expect(unitButton('pair')).toHaveAttribute('aria-pressed', 'true');
    expect(picked(dict.rx.leftGrid)).toEqual(['2.5']);
    expect(picked(dict.rx.rightGrid)).toEqual(['2.5']);
  });

  it('starts an eye whose saved power is not an available chip with nothing chosen', () => {
    useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: -3.5, right: -3 } });
    renderBox();
    expect(picked(dict.rx.leftGrid)).toEqual([]);
    expect(picked(dict.rx.rightGrid)).toEqual(['3.0']);
  });

  it("takes a guest's power once it loads from the device", async () => {
    localStorage.setItem(GUEST_RX_KEY, JSON.stringify({ left: -1.25, right: -3 }));
    useSessionStore.getState().setUser(null);
    renderBox();
    expect(await grid(dict.rx.leftGrid).findByRole('button', { name: '1.25', pressed: true })).toBeInTheDocument();
    expect(picked(dict.rx.rightGrid)).toEqual(['3.0']);
  });

  it('takes a Default Rx that loads late when the shopper has not picked', () => {
    renderBox();
    expect(picked(dict.rx.leftGrid)).toEqual([]);
    act(() => useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: -1.25, right: -3 } }));
    expect(picked(dict.rx.leftGrid)).toEqual(['1.25']);
    expect(picked(dict.rx.rightGrid)).toEqual(['3.0']);
  });

  it('counts a press on the chosen power as a pick, so a Default Rx that loads late does not move it', async () => {
    useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: -2.5, right: -2.5 } });
    renderBox();
    await userEvent.click(chip(dict.rx.leftGrid, '2.5'));
    act(() => useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: -1.25, right: -3 } }));
    expect(picked(dict.rx.leftGrid)).toEqual(['2.5']);
  });

  it('keeps what the shopper picked when a Default Rx loads late', async () => {
    renderBox();
    await userEvent.click(chip(dict.rx.leftGrid, '8.0'));
    act(() => useSessionStore.getState().setUser({ id: 'u1', name: 'Mai', phone: '0900000000', defaultRx: { left: -1.25, right: -3 } }));
    expect(picked(dict.rx.leftGrid)).toEqual(['8.0']);
    expect(picked(dict.rx.rightGrid)).toEqual([]);
  });
});

describe('AddToCart — price, quantity and placement (spec #384)', () => {
  it("shows the first variant's price per lens in both modes, with no was-price", async () => {
    renderBox();
    expect(screen.getByText('110.000₫')).toBeInTheDocument();
    expect(screen.getByText(dict.pdp.perUnit.single)).toBeInTheDocument();
    expect(screen.queryByText('150.000₫')).not.toBeInTheDocument();
    await userEvent.click(unitButton('single'));
    expect(screen.getByText('110.000₫')).toBeInTheDocument();
    expect(screen.getByText(dict.pdp.perUnit.single)).toBeInTheDocument();
  });

  it('turns minus off at 1 and plus off at the most a line may hold, each keeping the focus', async () => {
    renderBox();
    await pickPair();
    const [minus, plus] = [dict.common.decreaseQty, dict.common.increaseQty].map((name) => screen.getByRole('button', { name }));
    expect(minus).toHaveAttribute('aria-disabled', 'true');
    expect(plus).not.toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(plus);
    expect(minus).not.toHaveAttribute('aria-disabled', 'true');
    for (let n = 2; n < MAX_LINE_QUANTITY + 2; n++) fireEvent.click(plus);
    expect(plus.previousElementSibling).toHaveTextContent(String(MAX_LINE_QUANTITY));
    expect(plus).toHaveAttribute('aria-disabled', 'true');
    plus.focus();
    await userEvent.click(plus);
    expect(plus).toHaveFocus();
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines[0].quantity).toBe(MAX_LINE_QUANTITY);
  });

  it('never lets the quantity go below 1', async () => {
    renderBox();
    await pickPair();
    await userEvent.click(screen.getByRole('button', { name: dict.common.decreaseQty }));
    await userEvent.click(addButton());
    await userEvent.click(screen.getByRole('button', { name: dict.common.increaseQty }));
    await userEvent.click(screen.getByRole('button', { name: dict.common.increaseQty }));
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines[0].quantity).toBe(4);
  });

  it.each(['quickDesktop', 'quickMobile'] as const)('labels the quantity per unit in %s', async (placement) => {
    renderBox(makeProduct(), placement);
    expect(screen.getByText(dict.pdp.quantityOf.pair)).toBeInTheDocument();
    await userEvent.click(unitButton('single'));
    expect(screen.getByText(dict.pdp.quantityOf.single)).toBeInTheDocument();
  });

  it('labels the quantity "Số lượng" on the page', async () => {
    renderBox(makeProduct(), 'page');
    expect(screen.getByText(dict.pdp.quantity)).toBeInTheDocument();
    await userEvent.click(unitButton('single'));
    expect(screen.getByText(dict.pdp.quantity)).toBeInTheDocument();
  });

  it.each([['quickDesktop', true], ['quickMobile', false], ['page', true]] as const)(
    'in %s heads the buy box with the price: %s (mobile quick-add draws it beside the picture)',
    (placement, shown) => {
      renderBox(makeProduct(), placement);
      expect(screen.queryByText('110.000₫') !== null).toBe(shown);
    },
  );

  it.each(Object.keys(PLACEMENTS) as BuyBoxPlacement[])('in %s draws "Mua ngay" then "Thêm vào giỏ"; only the page has the bar it keeps room for', (placement) => {
    renderBox(makeProduct(), placement);
    expect(buyNowButton().nextElementSibling).toBe(addButton());
    expect(document.querySelector('[data-buy-bar]') !== null).toBe(placement === 'page');
  });
});

describe('AddToCart — the line (spec #384)', () => {
  it('builds a pair line on the first variant, with the lineKey it had before the chips', async () => {
    renderBox();
    await userEvent.click(chip(dict.rx.leftGrid, '2.5'));
    await userEvent.click(chip(dict.rx.rightGrid, '3.0'));
    await userEvent.click(addButton());
    const [line] = useCartStore.getState().lines;
    expect(line).toMatchObject({
      variantId: 'v1', purchaseUnit: 'pair', rx: { sameBothEyes: false, left: { sph: -2.5 }, right: { sph: -3 } }, unitPrice: 220_000,
    });
    // Today's key for this line, written out so a change of key fails here.
    expect(line.lineKey).toBe('v1~sph.-3.00~sph.-2.50');
  });

  it('builds a one-lens line with the lineKey it had before the chips', async () => {
    renderBox();
    await userEvent.click(unitButton('single'));
    await userEvent.click(chip(dict.rx.power, '1.25'));
    await userEvent.click(addButton());
    const [line] = useCartStore.getState().lines;
    expect(line).toMatchObject({ variantId: 'v1', purchaseUnit: 'single', rx: { sph: -1.25 }, unitPrice: 110_000 });
    expect(line.lineKey).toBe('v1~single~sph.-1.25');
  });

  it('sends the number -1 for the chip written "1.0": the line, its key and the buy-now line (#539)', async () => {
    renderBox(makeProduct({ powers: [{ sph: 0, available: true }, { sph: -1, available: true }] }));
    await userEvent.click(unitButton('single'));
    await userEvent.click(chip(dict.rx.power, '1.0'));
    await userEvent.click(addButton());
    const [line] = useCartStore.getState().lines;
    expect(line.rx).toEqual({ sph: -1 });
    expect(line.lineKey).toBe('v1~single~sph.-1.00');
    await waitFor(() => expect(toasts()).toEqual([{ tone: 'success', message: 'Added Hazel (1.0) to your cart' }]));
    await userEvent.click(buyNowButton());
    expect(useCartStore.getState().buyNowLine?.rx).toEqual({ sph: -1 });
  });

  it('adds once for two clicks in the same task: the synchronous double-submit guard', async () => {
    renderBox();
    await pickPair();
    act(() => {
      fireEvent.click(addButton());
      fireEvent.click(addButton());
    });
    expect(useCartStore.getState().lines).toEqual([expect.objectContaining({ quantity: 1 })]);
  });

  it('goes to checkout once for two clicks on "Mua ngay" in the same task', async () => {
    renderBox();
    await pickPair();
    act(() => {
      fireEvent.click(buyNowButton());
      fireEvent.click(buyNowButton());
    });
    expect(push).toHaveBeenCalledTimes(1);
    expect(vi.mocked(track).mock.calls.filter(([event]) => event.name === 'add_to_cart')).toHaveLength(1);
  });

  it('adds again for a second, separate tap', async () => {
    renderBox();
    await pickPair();
    await userEvent.click(addButton());
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines).toEqual([expect.objectContaining({ quantity: 2 })]);
  });

  it('opens no drawer: the line is in the cart at the tap (spec #384, owner ruling of 20 Dec)', async () => {
    renderBox();
    await pickPair();
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  describe('the flight (spec #384)', () => {
    beforeEach(() => {
      startFlights();
      document.body.insertAdjacentHTML('beforeend', '<img id="from" src="/a.jpg" />');
    });
    afterEach(async () => {
      await endFlights();
      document.getElementById('from')?.remove();
    });
    const flyFrom = () => document.getElementById('from');

    it('plays on "Thêm vào giỏ" from the picture it is given, with the line already in the cart', async () => {
      render(<AddToCart product={makeProduct()} locale="en" dict={dict} placement="page" flyFrom={flyFrom} />);
      await pickPair();
      await userEvent.click(addButton());
      expect(flight.animate).toHaveBeenCalled();
      expect(useCartStore.getState().lines).toHaveLength(1);
    });

    it('never plays on "Mua ngay", which shows no toast', async () => {
      render(<AddToCart product={makeProduct()} locale="en" dict={dict} placement="page" flyFrom={flyFrom} />);
      await pickPair();
      await userEvent.click(buyNowButton());
      expect(flight.animate).not.toHaveBeenCalled();
      expect(toasts()).toEqual([]);
    });

    it('toasts each of two adds in the air, once the last has landed', async () => {
      render(<AddToCart product={makeProduct()} locale="en" dict={dict} placement="page" flyFrom={flyFrom} />);
      await pickPair();
      await userEvent.click(addButton());
      await userEvent.click(addButton());
      expect(toasts()).toEqual([]);
      flight.land();
      await waitFor(() => expect(toasts()).toHaveLength(2));
    });

    it.each(Object.keys(PLACEMENTS) as BuyBoxPlacement[])('toasts the added lens once, when the badge shows it, in the %s placement', async (placement) => {
      const onDone = vi.fn();
      render(<AddToCart product={makeProduct()} locale="en" dict={dict} placement={placement} flyFrom={flyFrom} onDone={onDone} />);
      await pickPair();
      await userEvent.click(addButton());
      expect(onDone).toHaveBeenCalledTimes(1);
      expect(toasts()).toEqual([]);
      flight.land();
      await waitFor(() => expect(toasts()).toEqual([{ tone: 'success', message: 'Added Hazel (L 0 · R 0) to your cart' }]));
      expect(useCartBadgeHold.getState().held).toBeNull();
    });
  });

  it('sets the buy-now line on Mua ngay and goes to checkout, leaving the cart alone', async () => {
    renderBox();
    await pickPair('2.5');
    await userEvent.click(buyNowButton());
    expect(useCartStore.getState().lines).toEqual([]);
    expect(useCartStore.getState().buyNowLine).toMatchObject({ variantId: 'v1', purchaseUnit: 'pair', rx: { left: { sph: -2.5 } } });
    expect(push).toHaveBeenCalledWith('/en/checkout');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sends view_item on open and add_to_cart on each add, as before', async () => {
    renderBox();
    expect(track).toHaveBeenCalledWith({ name: 'view_item', params: { items: [VIEWED] } });
    await pickPair();
    await userEvent.click(addButton());
    expect(track).toHaveBeenLastCalledWith({
      name: 'add_to_cart',
      params: { currency: 'VND', value: 220_000, items: [{ ...VIEWED, item_variant: 'H-BR-10', price: 220_000 }] },
    });
  });

  it.each(['quickDesktop', 'quickMobile'] as const)('sends view_item as Quick Add opens, and one add_to_cart on "Mua ngay" (%s)', async (placement) => {
    renderBox(makeProduct(), placement);
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'view_item', params: { items: [VIEWED] } });
    await pickPair();
    await userEvent.click(buyNowButton());
    expect(track).toHaveBeenCalledTimes(2);
    expect(track).toHaveBeenLastCalledWith({
      name: 'add_to_cart',
      params: { currency: 'VND', value: 220_000, items: [{ ...VIEWED, item_variant: 'H-BR-10', price: 220_000 }] },
    });
    expect(useCartStore.getState().lines).toEqual([]);
    expect(push).toHaveBeenCalledWith('/en/checkout');
  });
});

describe('AddToCart — pressed with a power missing (designer answer 18)', () => {
  /** Written out from the designer's answer, one for every locale. */
  const asked: Record<Locale, string> = {
    vi: 'Vui lòng chọn độ cận để thêm sản phẩm vào giỏ hàng',
    en: 'Please choose your power to add this product to your cart',
  };
  const scrolled: Element[] = [];
  beforeEach(() => {
    scrolled.length = 0;
    vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(function (this: Element) { scrolled.push(this); });
  });
  afterEach(() => { vi.mocked(Element.prototype.scrollIntoView).mockRestore(); });

  const buttons = { 'Thêm vào giỏ': addButton, 'Mua ngay': buyNowButton };
  const presses = (Object.keys(PLACEMENTS) as BuyBoxPlacement[]).flatMap((placement) => (['Thêm vào giỏ', 'Mua ngay'] as const).map((name) => [name, placement] as const));

  it.each(presses)('"%s" in %s only scrolls to the grids and asks for the powers', async (name, placement) => {
    const onDone = vi.fn();
    render(<AddToCart product={makeProduct()} locale="en" dict={dict} placement={placement} onDone={onDone} />);
    vi.mocked(track).mockClear();
    expect(buttons[name]()).toBeEnabled();
    await userEvent.click(buttons[name]());
    expect(toasts()).toEqual([{ tone: 'neutral', message: asked.en }]);
    expect(scrolled).toHaveLength(1);
    expect(scrolled[0]).toContainElement(screen.getByRole('group', { name: dict.rx.leftGrid }));
    expect(scrolled[0]).toContainElement(screen.getByRole('group', { name: dict.rx.rightGrid }));
    expect(useCartStore.getState()).toMatchObject({ lines: [], buyNowLine: null });
    expect(track).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it.each(['leftGrid', 'rightGrid'] as const)('asks while a pair has only its %s power, then adds once the other is chosen', async (first) => {
    renderBox();
    await userEvent.click(chip(dict.rx[first], '2.5'));
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines).toEqual([]);
    expect(toasts()).toEqual([{ tone: 'neutral', message: asked.en }]);
    await userEvent.click(chip(dict.rx[first === 'leftGrid' ? 'rightGrid' : 'leftGrid'], '2.5'));
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it('asks for the one power of "Mua theo chiếc", and needs no more than it', async () => {
    renderBox();
    await userEvent.click(unitButton('single'));
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines).toEqual([]);
    expect(scrolled[0]).toContainElement(screen.getByRole('group', { name: dict.rx.power }));
    await userEvent.click(chip(dict.rx.power, '2.5'));
    await userEvent.click(addButton());
    expect(useCartStore.getState().lines).toMatchObject([{ purchaseUnit: 'single', rx: { sph: -2.5 } }]);
  });

  it.each(locales)('asks in %s', async (locale) => {
    const t = getDictionary(locale);
    render(<AddToCart product={makeProduct()} locale={locale} dict={t} placement="page" />);
    await userEvent.click(screen.getByRole('button', { name: t.common.addToCart }));
    expect(toasts()).toEqual([{ tone: 'neutral', message: asked[locale] }]);
  });
});

describe('AddToCart — an accessory (spec #384)', () => {
  it('shows no unit switch and no grid, and adds a unit-less line keyed by its variant', async () => {
    renderBox(makeProduct({ requiresRx: false, powers: [] }));
    expect(screen.queryByRole('group', { name: dict.pdp.buyAs })).not.toBeInTheDocument();
    expect(screen.queryByRole('group', { name: dict.rx.leftGrid })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: dict.rx.hint.title })).not.toBeInTheDocument();
    expect(addButton()).toBeEnabled();
    await userEvent.click(addButton());
    const [line] = useCartStore.getState().lines;
    expect(line.rx).toBeUndefined();
    expect(line.purchaseUnit).toBeUndefined();
    expect(line.lineKey).toBe('v1');
  });

  /** Written out from spec #526, one for every locale. */
  const added: Record<Locale, string> = { vi: 'Đã thêm Hazel vào giỏ', en: 'Added Hazel to your cart' };
  it.each(locales)('toasts its name alone, in %s', async (locale) => {
    render(<AddToCart product={makeProduct({ requiresRx: false, powers: [] })} locale={locale} dict={getDictionary(locale)} placement="quickDesktop" />);
    await userEvent.click(screen.getByRole('button', { name: getDictionary(locale).common.addToCart }));
    await waitFor(() => expect(toasts()).toEqual([{ tone: 'success', message: added[locale] }]));
  });
});

describe('AddToCart — the hint (spec #384)', () => {
  const hintButton = () => screen.getByRole('button', { name: dict.rx.hint.title });
  const lines = () => screen.queryByRole('tooltip');

  it('shows the three lines on hover and hides them after', async () => {
    renderBox();
    expect(lines()).not.toBeInTheDocument();
    await userEvent.hover(hintButton());
    expect(within(lines()!).getAllByRole('listitem').map((li) => li.textContent)).toEqual(Object.values(dict.rx.hint.lines));
    await userEvent.unhover(hintButton());
    expect(lines()).not.toBeInTheDocument();
  });

  it('shows them on keyboard focus', async () => {
    renderBox();
    act(() => hintButton().focus());
    expect(lines()).toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(lines()).not.toBeInTheDocument();
  });

  it('toggles them on a tap', async () => {
    renderBox();
    await userEvent.pointer({ keys: '[TouchA]', target: hintButton() });
    expect(lines()).toBeInTheDocument();
    await userEvent.pointer({ keys: '[TouchA]', target: hintButton() });
    expect(lines()).not.toBeInTheDocument();
  });
});

describe('AddToCart — copy in every locale (spec #384)', () => {
  it.each(locales)('%s has its own buy box copy', async (locale) => {
    const t = getDictionary(locale);
    render(<AddToCart product={makeProduct()} locale={locale} dict={t} placement="quickDesktop" />);
    for (const text of [t.pdp.unitOptions.pair, t.pdp.unitOptions.single, t.rx.leftGrid, t.rx.rightGrid, t.pdp.quantityOf.pair, t.pdp.perUnit.single, t.rx.hint.title]) {
      expect(text.trim()).not.toBe('');
      expect(screen.getByText(text)).toBeInTheDocument();
    }
    await userEvent.hover(screen.getByRole('button', { name: t.rx.hint.title }));
    const lines = Object.values(t.rx.hint.lines);
    expect(lines).toHaveLength(3);
    for (const line of lines) expect(screen.getByText(line)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: t.pdp.unitOptions.single }));
    expect(screen.getByText(t.pdp.quantityOf.single)).toBeInTheDocument();
    expect(screen.getByText(t.rx.power)).toBeInTheDocument();
  });
});
