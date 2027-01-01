import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest';
import { lineKey } from '@/lib/cart/line-key';
import { VOUCHER_CODE_MAX } from '@/lib/api/schemas/cart';
import type { RxInput } from '@/lib/api/schemas/rx';
import type { CartLine } from './cart.types';

const rxA: RxInput = { sameBothEyes: true, right: { sph: -2.5 }, left: { sph: -2.5 } };
const rxB: RxInput = { sameBothEyes: true, right: { sph: -3 }, left: { sph: -3 } };

function makeLine(rx?: RxInput, quantity = 1): CartLine {
  return {
    lineKey: lineKey('v1', rx),
    productId: 'p1', variantId: 'v1', name: 'Aqua', sku: 'SKU1',
    unitPrice: 25, currency: 'USD', quantity,
    rx: rx as CartLine['rx'],
  };
}

const KEY = 'vivimoon-cart';
const seed = (lines: CartLine[]) =>
  localStorage.setItem(KEY, JSON.stringify({ state: { lines }, version: 0 }));

/** The store is a module singleton, so hydration tests need a fresh module. */
async function freshStore() {
  vi.resetModules();
  const mod = await import('./cart-store');
  return mod.useCartStore;
}

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
});

afterEach(() => { vi.restoreAllMocks(); });

describe('useCartStore — delegation to cartReducer', () => {
  it('keeps the same variant at different prescriptions as two lines', async () => {
    const store = await freshStore();
    store.getState().add(makeLine(rxA));
    store.getState().add(makeLine(rxB));
    expect(store.getState().lines).toHaveLength(2);
  });

  it('merges quantity at the same prescription', async () => {
    const store = await freshStore();
    store.getState().add(makeLine(rxA));
    store.getState().add(makeLine(rxA, 2));
    expect(store.getState().lines).toHaveLength(1);
    expect(store.getState().lines[0].quantity).toBe(3);
  });

  it('removes and clears by lineKey', async () => {
    const store = await freshStore();
    store.getState().add(makeLine(rxA));
    store.getState().add(makeLine(rxB));
    store.getState().remove(lineKey('v1', rxA));
    expect(store.getState().lines).toHaveLength(1);
    store.getState().clear();
    expect(store.getState().lines).toHaveLength(0);
  });
});

describe('useCartStore — persistence', () => {
  it('does not READ storage before rehydrate is called', async () => {
    // This is what skipHydration buys. It does NOT prevent writes: persist wraps
    // setState unconditionally, so every mutation persists regardless.
    seed([makeLine(rxA)]);
    const store = await freshStore();
    expect(store.getState().lines).toHaveLength(0);
  });

  it('picks up a pre-seeded cart on rehydrate', async () => {
    seed([makeLine(rxA)]);
    const store = await freshStore();
    await store.persist.rehydrate();
    expect(store.getState().lines).toHaveLength(1);
    expect(store.getState().lines[0].lineKey).toBe(lineKey('v1', rxA));
  });

  it('persists a mutation under vivimoon-cart', async () => {
    const store = await freshStore();
    await store.persist.rehydrate();
    store.getState().add(makeLine(rxA));
    const stored = JSON.parse(localStorage.getItem(KEY)!);
    expect(stored.state.lines).toHaveLength(1);
  });

  it('round-trips a prescription through storage without splitting the line', async () => {
    // JSON.stringify drops undefined; if the rehydrated Rx hashed differently the
    // line would duplicate itself on the next add.
    const store = await freshStore();
    await store.persist.rehydrate();
    store.getState().add(makeLine(rxA));
    const store2 = await freshStore();
    await store2.persist.rehydrate();
    store2.getState().add(makeLine(rxA));
    expect(store2.getState().lines).toHaveLength(1);
    expect(store2.getState().lines[0].quantity).toBe(2);
  });

  it('keeps unticked lines and the voucher pick across a reload', async () => {
    const store = await freshStore();
    await store.persist.rehydrate();
    store.getState().add(makeLine(rxA));
    store.getState().add(makeLine(rxB));
    store.getState().tick(lineKey('v1', rxA), false);
    store.getState().setVoucherCode('NEW30');
    const store2 = await freshStore();
    await store2.persist.rehydrate();
    expect(store2.getState().lines).toHaveLength(2);
    expect(store2.getState().unticked).toEqual([lineKey('v1', rxA)]);
    expect(store2.getState().voucherCode).toBe('NEW30');
  });

  // The last: a pasted message saved before the box had a limit, which the server refuses the whole price for.
  it.each([42, '', null, ['NEW30'], { code: 'NEW30' }, 'A'.repeat(VOUCHER_CODE_MAX + 1)])('reads stored junk %j as no pick', async (junk) => {
    localStorage.setItem(KEY, JSON.stringify({ state: { lines: [], voucherCode: junk }, version: 0 }));
    const store = await freshStore();
    await store.persist.rehydrate();
    expect(store.getState().voucherCode).toBeUndefined();
  });

  it.each(['remove', 'removeLines'] as const)('drops the pick when %s empties the cart, and keeps it while a line is left', async (how) => {
    const store = await freshStore();
    await store.persist.rehydrate();
    store.getState().add(makeLine(rxA));
    store.getState().add(makeLine(rxB));
    store.getState().setVoucherCode('NEW30');
    const take = (k: string) => (how === 'remove' ? store.getState().remove(k) : store.getState().removeLines(store.getState().lines.filter((l) => l.lineKey === k)));
    take(lineKey('v1', rxA));
    expect(store.getState().voucherCode).toBe('NEW30');
    take(lineKey('v1', rxB));
    expect(store.getState().voucherCode).toBeUndefined();
  });

  describe('a code picked on an empty cart (the wallet\'s "Dùng", spec #425)', () => {
    it('is kept when the first line is added, and when a second one follows', async () => {
      const store = await freshStore();
      await store.persist.rehydrate();
      store.getState().setVoucherCode('NEW30');
      expect(store.getState().voucherCode).toBe('NEW30');
      store.getState().add(makeLine(rxA));
      expect(store.getState().voucherCode).toBe('NEW30');
      store.getState().add(makeLine(rxB));
      expect(store.getState().voucherCode).toBe('NEW30');
    });

    it('is kept across a reload with no line in the cart, and still there when the first line is added', async () => {
      const store = await freshStore();
      await store.persist.rehydrate();
      store.getState().setVoucherCode('NEW30');
      const store2 = await freshStore();
      await store2.persist.rehydrate();
      expect(store2.getState().lines).toHaveLength(0);
      expect(store2.getState().voucherCode).toBe('NEW30');
      store2.getState().add(makeLine(rxA));
      expect(store2.getState().voucherCode).toBe('NEW30');
    });

    it('is kept when it is picked before the stored cart has loaded', async () => {
      localStorage.setItem(KEY, JSON.stringify({ state: { lines: [], voucherCode: 'OLD' }, version: 0 }));
      const store = await freshStore();
      store.getState().setVoucherCode('NEW30');
      await store.persist.rehydrate();
      expect(store.getState().voucherCode).toBe('NEW30');
    });

    it('goes when the line that followed it is removed, as for any pick', async () => {
      const store = await freshStore();
      await store.persist.rehydrate();
      store.getState().setVoucherCode('NEW30');
      store.getState().add(makeLine(rxA));
      store.getState().remove(lineKey('v1', rxA));
      expect(store.getState().voucherCode).toBeUndefined();
    });
  });

  it('forgets the stored pick when the cart is cleared', async () => {
    const store = await freshStore();
    await store.persist.rehydrate();
    store.getState().setVoucherCode('NEW30');
    store.getState().clear();
    const store2 = await freshStore();
    await store2.persist.rehydrate();
    expect(store2.getState().voucherCode).toBeUndefined();
  });

  it('removes the ordered lines after placement and keeps the unticked one', async () => {
    const store = await freshStore();
    await store.persist.rehydrate();
    store.getState().add(makeLine(rxA));
    store.getState().add(makeLine(rxB));
    store.getState().tick(lineKey('v1', rxA), false);
    store.getState().removeLines(store.getState().lines.filter((l) => l.lineKey === lineKey('v1', rxB)));
    expect(store.getState().lines.map((l) => l.lineKey)).toEqual([lineKey('v1', rxA)]);
  });
});

describe('useCartStore — one id for each adding of a line (#651)', () => {
  it('gives a line added again another id, and keeps the id through a raise, an edit and a reload', async () => {
    const store = await freshStore();
    await store.persist.rehydrate();
    const id = () => store.getState().lines[0].addId;
    store.getState().add(makeLine(rxA));
    const first = id();
    expect(first).toEqual(expect.any(String));
    store.getState().add(makeLine(rxA));
    store.getState().edit(lineKey('v1', rxA), { ...store.getState().lines[0], rx: rxB as CartLine['rx'] });
    const reloaded = await freshStore();
    await reloaded.persist.rehydrate();
    expect(reloaded.getState().lines).toEqual([expect.objectContaining({ lineKey: lineKey('v1', rxB), quantity: 2, addId: first })]);
    store.getState().remove(lineKey('v1', rxB));
    store.getState().add(makeLine(rxA));
    expect(id()).not.toBe(first);
  });

  it('keeps a cart saved before lines had an id, whose order still takes it and never a line added since', async () => {
    seed([makeLine(rxA, 2)]);
    const store = await freshStore();
    await store.persist.rehydrate();
    const ordered = store.getState().lines;
    expect(ordered).toEqual([expect.objectContaining({ lineKey: lineKey('v1', rxA), quantity: 2 })]);
    store.getState().removeLines(ordered);
    expect(store.getState().lines).toEqual([]);
    store.getState().add(makeLine(rxA));
    store.getState().removeLines(ordered);
    expect(store.getState().lines).toHaveLength(1);
  });
});

describe('useCartStore — hydration gating', () => {
  it('starts un-hydrated and flips once rehydrate resolves', async () => {
    const store = await freshStore();
    expect(store.getState().hydrated).toBe(false);
    await store.persist.rehydrate();
    expect(store.getState().hydrated).toBe(true);
  });

  it('exposes hydrated so the UI can gate mutations on it', async () => {
    // Gating is the ONLY real protection here: persist wraps setState, so a
    // mutation before rehydrate writes to storage and destroys the stored cart
    // before merge could ever union them. The hydrator calls rehydrate on mount,
    // which closes the window in practice; `hydrated` closes it in principle.
    const store = await freshStore();
    expect('hydrated' in store.getState()).toBe(true);
  });

  it('merge unions stored lines with in-memory ones rather than replacing', async () => {
    // Defence in depth for callers that populate state without writing first —
    // e.g. the guest-to-member cart merge.
    const store = await freshStore();
    store.getState().add(makeLine(rxB));
    seed([makeLine(rxA)]);          // storage replaced after the write
    await store.persist.rehydrate();
    expect(store.getState().lines).toHaveLength(2);
  });

  it('merge folds matching lines together by lineKey', async () => {
    const store = await freshStore();
    store.getState().add(makeLine(rxA));
    seed([makeLine(rxA, 2)]);
    await store.persist.rehydrate();
    expect(store.getState().lines).toHaveLength(1);
    expect(store.getState().lines[0].quantity).toBe(3);
  });

  /**
   * The fold above is right for the one window it was built for — a line added
   * between mount and hydration. The window closes once hydration lands, and
   * after that `lines` IS the stored cart: folding it into itself sums every
   * quantity with its own. Nothing exercised a second rehydrate, so the cart
   * doubled on every page load until the badge read 2^48 (#75).
   *
   * CartHydrator calls rehydrate from an effect, which React StrictMode runs
   * twice per mount, so this is reached in development on the first load.
   */
  it('leaves quantities alone when rehydrate runs more than once', async () => {
    const store = await freshStore();
    seed([makeLine(rxA, 2)]);

    await store.persist.rehydrate();
    expect(store.getState().lines[0].quantity).toBe(2);

    await store.persist.rehydrate();
    await store.persist.rehydrate();
    expect(store.getState().lines).toHaveLength(1);
    expect(store.getState().lines[0].quantity).toBe(2);
  });

  it('takes the stored cart on a later rehydrate, so another tab wins rather than doubles', async () => {
    const store = await freshStore();
    seed([makeLine(rxA, 1)]);
    await store.persist.rehydrate();

    // Another tab changed the cart; rehydrating here must adopt that, not add to it.
    seed([makeLine(rxA, 5)]);
    await store.persist.rehydrate();

    expect(store.getState().lines[0].quantity).toBe(5);
  });
});

describe('useCartStore — buyNowLine (Task 12)', () => {
  it('sets and clears buyNowLine independently of lines', async () => {
    const store = await freshStore();
    store.getState().add(makeLine(rxA));
    store.getState().setBuyNowLine(makeLine(rxB));

    expect(store.getState().lines).toHaveLength(1);
    expect(store.getState().buyNowLine).not.toBeNull();

    store.getState().clearBuyNowLine();
    expect(store.getState().buyNowLine).toBeNull();
    expect(store.getState().lines).toHaveLength(1); // untouched by the clear
  });

  it('comes back after a reload of the tab, from its session storage and never from the saved cart', async () => {
    const store = await freshStore();
    store.getState().setBuyNowLine(makeLine(rxA));
    await store.persist.rehydrate();
    expect('buyNowLine' in JSON.parse(localStorage.getItem(KEY)!).state).toBe(false);

    const reloaded = await freshStore();
    expect(reloaded.getState().buyNowLine).toBeNull(); // as the server drew it, until the hydrator runs
    await reloaded.persist.rehydrate();
    expect(reloaded.getState().buyNowLine).toMatchObject(makeLine(rxA));
  });

  it('never turns up in a later visit, nor once it is cleared', async () => {
    const store = await freshStore();
    store.getState().setBuyNowLine(makeLine(rxA));
    sessionStorage.clear(); // the tab was closed
    const nextVisit = await freshStore();
    await nextVisit.persist.rehydrate();
    expect(nextVisit.getState().buyNowLine).toBeNull();

    nextVisit.getState().setBuyNowLine(makeLine(rxA));
    nextVisit.getState().clearBuyNowLine();
    const reloaded = await freshStore();
    await reloaded.persist.rehydrate();
    expect(reloaded.getState().buyNowLine).toBeNull();
  });

  it.each(['not json {{{', '{"lineKey":"x"}'])('reads a stored value it cannot use as none: %s', async (stored) => {
    sessionStorage.setItem('vivimoon-buy-now', stored);
    const store = await freshStore();
    await store.persist.rehydrate();
    expect(store.getState()).toMatchObject({ hydrated: true, buyNowLine: null });
  });
});

describe('useCartStore — resilience', () => {
  it('works for the visit when storage is full, and the older saved cart never comes back over it (#508)', async () => {
    seed([makeLine(rxA)]);
    const store = await freshStore();
    await store.persist.rehydrate();
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full.', 'QuotaExceededError'); });

    store.getState().add(makeLine(rxB));
    store.getState().updateQty(lineKey('v1', rxB), 3);
    store.getState().remove(lineKey('v1', rxA));
    await store.persist.rehydrate();
    expect(store.getState().lines.map((l) => [l.lineKey, l.quantity])).toEqual([[lineKey('v1', rxB), 3]]);

    setItem.mockRestore();
    store.getState().updateQty(lineKey('v1', rxB), 2);
    expect(JSON.parse(localStorage.getItem(KEY)!).state.lines).toMatchObject([{ lineKey: lineKey('v1', rxB), quantity: 2 }]);
  });

  it('falls back to an empty cart on an unparseable stored value', async () => {
    localStorage.setItem(KEY, 'not json {{{');
    const store = await freshStore();
    await expect(store.persist.rehydrate()).resolves.not.toThrow();
    expect(store.getState().lines).toEqual([]);
  });

  it('survives a stored value of the wrong shape', async () => {
    localStorage.setItem(KEY, JSON.stringify({ state: { lines: null }, version: 0 }));
    const store = await freshStore();
    await store.persist.rehydrate();
    expect(Array.isArray(store.getState().lines)).toBe(true);
  });

  it('drops a malformed stored line and keeps the valid ones', async () => {
    const good = makeLine();
    const bad = { lineKey: 'broken', quantity: 'lots' };
    localStorage.setItem(KEY, JSON.stringify({ state: { lines: [bad, good] }, version: 0 }));
    const store = await freshStore();
    await store.persist.rehydrate();
    expect(store.getState().lines).toEqual([good]);
  });
});
