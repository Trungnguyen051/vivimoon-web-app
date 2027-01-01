import { describe, it, expect, beforeEach } from 'vitest';
import { Suspense } from 'react';
import { act, render, waitFor } from '@testing-library/react';
import { SuccessView } from './success-view';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { tickedLines } from '@/features/cart/cart-reducer';
import { useCartStore } from '@/features/cart/cart-store';
import type { CartLine } from '@/features/cart/cart.types';

// `use(params)` suspends on first render even for an already-resolved
// promise — same pattern as app/[locale]/cart/page.test.tsx.
async function renderSuccessPage() {
  await act(async () => {
    render(
      <Suspense fallback={null}>
        <SuccessView order={null} savedCode="VVM-TEST1" locale="en" dict={getDictionary('en')} />
      </Suspense>,
    );
    await Promise.resolve();
  });
}

function makeLine(overrides: Partial<CartLine> = {}): CartLine {
  return {
    lineKey: 'existing', productId: 'p0', variantId: 'v0', name: 'Existing',
    sku: 'SKU0', unitPrice: 125_000, currency: 'VND', quantity: 1,
    ...overrides,
  };
}

function seedLastOrder(overrides: Record<string, unknown> = {}) {
  sessionStorage.setItem('vivimoon-last-order', JSON.stringify({
    orderId: 'VVM-TEST1', currency: 'VND', value: 125_000,
    lines: [makeLine()],
    ...overrides,
  }));
}

beforeEach(() => {
  sessionStorage.clear();
  useCartStore.setState({ lines: [], hydrated: true, buyNowLine: null });
});

describe('SuccessPage — Buy Now (Task 12)', () => {
  it('clears the real cart after a normal (non-buy-now) order', async () => {
    useCartStore.getState().add(makeLine());
    seedLastOrder({ isBuyNow: false, lines: tickedLines(useCartStore.getState()) }); // the cart's own, as checkout saves them

    await renderSuccessPage();

    await waitFor(() => expect(useCartStore.getState().lines).toHaveLength(0));
  });

  it('keeps the unticked lines the order was not placed with', async () => {
    useCartStore.getState().add(makeLine());
    useCartStore.getState().add(makeLine({ lineKey: 'later', variantId: 'v9' }));
    useCartStore.getState().tick('later', false);
    useCartStore.getState().setVoucherCode('NEW30');
    seedLastOrder({ isBuyNow: false, lines: tickedLines(useCartStore.getState()) }); // the cart's own, as checkout saves them

    await renderSuccessPage();

    await waitFor(() => expect(useCartStore.getState().lines.map((l) => l.lineKey)).toEqual(['later']));
    expect(useCartStore.getState().voucherCode).toBeUndefined();
  });

  it('does not clear the real cart after a buy-now order', async () => {
    useCartStore.getState().add(makeLine());
    seedLastOrder({ isBuyNow: true, lines: tickedLines(useCartStore.getState()) });

    await renderSuccessPage();

    // Give the mount effect a tick to run, then assert the cart is untouched.
    await waitFor(() => expect(sessionStorage.getItem('vivimoon-last-order')).toBeNull());
    expect(useCartStore.getState().lines).toHaveLength(1);
    expect(useCartStore.getState().lines[0].lineKey).toBe('existing');
  });
});
