import { act, render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { CartLine } from './cart.types';
import { CartHydrator } from './cart-hydrator';
import { useCartStore } from './cart-store';

const KEY = 'vivimoon-cart';
const line = (id: string, quantity = 1): CartLine => ({ lineKey: id, productId: id, variantId: id, name: id, sku: id, unitPrice: 1, currency: 'VND', quantity });
const saved = () => JSON.parse(localStorage.getItem(KEY)!).state.lines.map((l: CartLine) => [l.lineKey, l.quantity]);
/** Another tab saves its cart: the browser tells every tab but the one that wrote. */
const otherTabSaves = (lines: CartLine[], key: string | null = KEY) => act(() => {
  localStorage.setItem(KEY, JSON.stringify({ state: { lines }, version: 0 }));
  window.dispatchEvent(new StorageEvent('storage', { key }));
});

beforeEach(() => {
  useCartStore.setState({ lines: [], hydrated: false });
  localStorage.setItem(KEY, JSON.stringify({ state: { lines: [line('sandkiss')] }, version: 0 }));
});

describe('CartHydrator', () => {
  it('takes over a lens added in another tab, so a change here keeps it', () => {
    render(<CartHydrator />);
    otherTabSaves([line('sandkiss'), line('savage-gray')]);
    act(() => useCartStore.getState().updateQty('sandkiss', 2));
    expect(saved()).toEqual([['sandkiss', 2], ['savage-gray', 1]]);
  });

  it('does not write back what it took over, which could undo what the other tab saves next', () => {
    render(<CartHydrator />);
    const write = vi.spyOn(Storage.prototype, 'setItem');
    otherTabSaves([line('savage-gray')]);
    expect(write).toHaveBeenCalledOnce(); // the other tab's own
    write.mockRestore();
  });

  it('reads the cart again when another tab clears the storage, and not for another key', () => {
    render(<CartHydrator />);
    otherTabSaves([line('other')], 'vivimoon-signed-in');
    expect(useCartStore.getState().lines.map((l) => l.lineKey)).toEqual(['sandkiss']);
    otherTabSaves([], null);
    expect(useCartStore.getState().lines).toEqual([]);
  });

  it('stops listening once it is gone', () => {
    render(<CartHydrator />).unmount();
    otherTabSaves([line('savage-gray')]);
    expect(useCartStore.getState().lines.map((l) => l.lineKey)).toEqual(['sandkiss']);
  });
});
