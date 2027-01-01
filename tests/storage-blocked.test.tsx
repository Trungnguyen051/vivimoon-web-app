import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AddToCart } from '@/components/commerce/add-to-cart';
import { CartHydrator } from '@/features/cart/cart-hydrator';
import { useCartStore } from '@/features/cart/cart-store';
import { readRecentSearches, writeRecentSearches } from '@/features/recent-searches/recent-searches';
import { readRecentlyViewed, recordViewed } from '@/features/recently-viewed/recently-viewed';
import { useDefaultRx, useSaveDefaultRx } from '@/features/session/default-rx';
import { sessionFlag } from '@/features/session/session-flag';
import { useSessionStore } from '@/features/session/session-store';
import { CheckoutView } from '@/app/[locale]/checkout/(flow)/checkout-view';
import { QrTransferView } from '@/app/[locale]/checkout/(flow)/qr/[code]/qr-transfer-view';
import { SuccessView } from '@/app/[locale]/checkout/success/success-view';
import { products, shippingOptionLabels } from '@/content/mock';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { markOpenedFromList, openedFromList } from '@/lib/orders/back-to-list';
import { storageOrMemory } from '@/lib/utils/browser-storage';
import { atWidth } from './at-width';
import { fillCheckoutForm, stubFetch } from './support/checkout-helpers';

/** A browser that blocks site storage throws on the read of `localStorage` itself (#494); hoisted, so the stores are built in that state. */
vi.hoisted(() => {
  for (const name of ['localStorage', 'sessionStorage']) {
    const get = () => { throw new DOMException('Access is denied for this document.', 'SecurityError'); };
    Object.defineProperty(window, name, { configurable: true, get });
    Object.defineProperty(globalThis, name, { configurable: true, get });
  }
});

const replace = vi.fn();
vi.mock('next/navigation', () => ({ usePathname: () => '/en/checkout', useRouter: () => ({ replace, refresh: vi.fn() }) }));

const dict = getDictionary('en');
const LINE = { lineKey: 'a', productId: 'p0', variantId: 'v0', name: 'Aqua', sku: 'S0', unitPrice: 125_000, currency: 'VND' as const, quantity: 1 };
const totals = { subtotal: 125_000, discount: 0, appliedVouchers: [], shipping: 15_000, total: 140_000, currency: 'VND' as const };
const pricedLine = { lineKey: 'a', variantId: 'v0', quantity: 1, unitPrice: 125_000, lineTotal: 125_000, currency: 'VND' as const };
const ORDER: PaymentOrder = {
  id: 'o1', code: 'VVM-X', status: 'placed', placedAt: '2026-11-13T10:00:00Z', lines: [pricedLine], totals,
  address: { recipient: 'Mai', phone: '0912345678', line1: '1 Lê Lợi', ward: 'Bến Nghé', province: 'Hồ Chí Minh' },
  payment: { method: 'cod', status: 'pending' },
};
const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });
const answers = (order: unknown) => stubFetch(vi.fn(async (path: string) =>
  ok(path.startsWith('/api/orders') ? order : path === '/api/cart/price' ? { ...totals, lines: [pricedLine], unavailableLines: [] } : {})));

beforeEach(() => {
  replace.mockClear();
  atWidth(true);
  useCartStore.setState({ lines: [], hydrated: false, buyNowLine: null });
  useSessionStore.setState({ user: null, status: 'anonymous' });
});
afterEach(() => vi.unstubAllGlobals());

describe('with site storage blocked', () => {
  it('is the state under test: reading either storage throws', () => {
    expect(() => localStorage).toThrow();
    expect(() => window.sessionStorage).toThrow();
  });

  it('the hydrator opens the cart, and a lens added is in it', async () => {
    render(<CartHydrator />);
    await waitFor(() => expect(useCartStore.getState().hydrated).toBe(true));
    render(<AddToCart product={products.find((p) => p.variants.some((v) => v.stock > 0))!} locale="en" dict={dict} placement="page" />);
    for (const name of [dict.rx.leftGrid, dict.rx.rightGrid]) {
      await userEvent.click(within(screen.getByRole('group', { name })).getByRole('button', { name: '0' }));
    }
    await userEvent.click(screen.getByRole('button', { name: dict.common.addToCart }));
    expect(useCartStore.getState().lines).toHaveLength(1);
  });

  it('a second hydrate (StrictMode, a remount) keeps the cart of this visit as it is', async () => {
    await useCartStore.persist.rehydrate();
    useCartStore.getState().add(LINE);
    const { lines } = useCartStore.getState();
    await useCartStore.persist.rehydrate();
    expect(useCartStore.getState().lines).toEqual(lines);
    expect(lines).toEqual([expect.objectContaining(LINE)]);
  });

  it('a placed order goes on to its success page, which takes its lines out of the cart', async () => {
    answers(ORDER);
    useCartStore.setState({ lines: [LINE], hydrated: true });
    const checkout = render(<CheckoutView locale="en" dict={dict} shippingOptions={shippingOptionLabels.en} />);
    await fillCheckoutForm();
    const pay = within(document.querySelector('[data-action-bar]') as HTMLElement).getByRole('button', { name: dict.checkout.pay });
    await waitFor(() => expect(pay).toBeEnabled());
    await userEvent.click(pay);
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/checkout/success?code=VVM-X'));
    checkout.unmount();

    render(<SuccessView order={null} savedCode="VVM-X" locale="en" dict={dict} />);
    await waitFor(() => expect(useCartStore.getState().lines).toEqual([]));
  });

  it('a QR order can be cancelled', async () => {
    answers({ ...ORDER, status: 'cancelled' });
    const placed = Date.parse(ORDER.placedAt);
    vi.spyOn(Date, 'now').mockReturnValue(placed);
    render(<QrTransferView order={{ ...ORDER, payment: { method: 'qr', status: 'pending', intent: { id: 'pi-1', method: 'qr', status: 'pending', qrCode: 'x' } } }} lines={[LINE]} now={placed} locale="en" dict={dict} />);
    await userEvent.click(screen.getByRole('button', { name: dict.qrPayment.cancel }));
    await userEvent.click(within(await screen.findByRole('alertdialog')).getByRole('button', { name: dict.qrPayment.cancel }));
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/en/cart'));
  });

  it('the lists kept on the device open empty and hold for the visit, as does the way back to the order list', () => {
    expect(readRecentSearches()).toEqual([]);
    expect(readRecentlyViewed()).toEqual([]);
    writeRecentSearches(['gray']);
    recordViewed('p1');
    markOpenedFromList('/en/account/orders/o1');
    expect(readRecentSearches()).toEqual(['gray']);
    expect(readRecentlyViewed()).toEqual(['p1']);
    expect(openedFromList('/en/account/orders/o1')).toBe(true);
  });

  it("a guest's Default Rx is ready, and holds for the visit once saved", async () => {
    const { result } = renderHook(() => ({ ...useDefaultRx(), save: useSaveDefaultRx() }));
    await waitFor(() => expect(result.current).toMatchObject({ ready: true, defaultRx: null }));
    await act(() => result.current.save({ left: -1, right: -2 }));
    expect(result.current.defaultRx).toEqual({ left: -1, right: -2 });
  });

  it('a mark for the visit (a closed power box, a cleared power) holds until it is taken off', () => {
    const flag = sessionFlag('test-flag');
    expect(flag.get()).toBe(false);
    flag.set(true);
    expect(flag.get()).toBe(true);
    flag.set(false);
    expect(flag.get()).toBe(false);
  });

  it('a browser that gives null for its storage (some Android in-app browsers) gets the stand-in too', () => {
    const storage = storageOrMemory(() => null);
    storage.setItem('a', '1');
    expect(storage.getItem('a')).toBe('1');
  });
});
