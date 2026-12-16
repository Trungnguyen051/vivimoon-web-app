import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { toPricingFields, usePricedCart } from './use-priced-cart';
import { apiRequest, type ApiResult } from '@/lib/api/client';
import type { CartLine } from './cart.types';
import type { PricedCart } from '@/lib/api/schemas/cart';
import type { SessionStatus } from '@/features/session/session-store';

vi.mock('@/lib/api/client', () => ({ apiRequest: vi.fn() }));

const mockedApiRequest = vi.mocked(apiRequest);

function makeLine(overrides: Partial<CartLine> = {}): CartLine {
  return {
    lineKey: 'k1',
    productId: 'p1',
    variantId: 'v1',
    name: 'Aqua',
    sku: 'SKU1',
    unitPrice: 25,
    currency: 'USD',
    quantity: 1,
    ...overrides,
  };
}

// Fixed, hand-picked totals — never unitPrice multiplied by quantity. That
// computation is banned in app/components/features by the Global Constraint
// the money grep enforces, tests included.
function pricedCartFor(line: CartLine, lineTotal: number): PricedCart {
  return {
    lines: [
      { lineKey: line.lineKey, variantId: line.variantId, quantity: line.quantity, unitPrice: line.unitPrice, lineTotal, currency: line.currency },
    ],
    unavailableLines: [],
    subtotal: lineTotal,
    discount: 0,
    appliedVouchers: [],
    shipping: 0,
    total: lineTotal,
    currency: line.currency,
  };
}

/** A promise this test resolves manually, to control arrival order precisely. */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((res) => {
    resolve = res;
  });
  return { promise, resolve };
}

async function flushMicrotasks() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

beforeEach(() => {
  mockedApiRequest.mockReset();
});

describe('toPricingFields', () => {
  it('carries the pricing inputs of each line, the Voucher code and the points toggle, and no price', () => {
    const line = makeLine({ quantity: 2, purchaseUnit: 'pair' });
    expect(toPricingFields([line], 'NEW30', true)).toEqual({
      lines: [{ lineKey: 'k1', variantId: 'v1', purchaseUnit: 'pair', rx: undefined, quantity: 2, bundle: undefined }],
      voucherCode: 'NEW30',
      usePoints: true,
    });
  });

  it('leaves out a Voucher code and a points toggle that are not set', () => {
    expect(Object.keys(toPricingFields([makeLine()], undefined, false))).toEqual(['lines']);
  });
});

describe('usePricedCart', () => {
  it('does not fire before hydration', () => {
    const lines = [makeLine()];
    const { result } = renderHook(({ lines, hydrated }) => usePricedCart(lines, { hydrated }), {
      initialProps: { lines, hydrated: false },
    });
    expect(mockedApiRequest).not.toHaveBeenCalled();
    expect(result.current.result).toBeNull();
  });

  it('fires the first price immediately once hydrated, with no debounce', async () => {
    const line = makeLine();
    const priced = pricedCartFor(line, 25);
    mockedApiRequest.mockResolvedValue({ ok: true, data: priced });

    const lines = [line];
    const { result } = renderHook(() => usePricedCart(lines, { hydrated: true }));

    await flushMicrotasks();

    expect(mockedApiRequest).toHaveBeenCalledTimes(1);
    expect(result.current.result).toEqual(priced);
    expect(result.current.isPending).toBe(false);
  });

  it('sends only lineKey/variantId/purchaseUnit/rx/quantity — never a client-supplied price', async () => {
    const line = makeLine();
    mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });
    renderHook(() => usePricedCart([line], { hydrated: true }));
    await flushMicrotasks();

    const [path, init] = mockedApiRequest.mock.calls[0];
    expect(path).toBe('/api/cart/price');
    const body = init?.body as { lines: unknown[] };
    expect(body.lines).toEqual([{ lineKey: line.lineKey, variantId: line.variantId, purchaseUnit: undefined, rx: undefined, quantity: line.quantity }]);
  });

  it('clears to null (not the previous result) the instant the cart becomes empty', async () => {
    const line = makeLine();
    const priced = pricedCartFor(line, 25);
    mockedApiRequest.mockResolvedValue({ ok: true, data: priced });

    const { result, rerender } = renderHook(({ lines }: { lines: CartLine[] }) => usePricedCart(lines, { hydrated: true }), {
      initialProps: { lines: [line] },
    });
    await flushMicrotasks();
    expect(result.current.result).toEqual(priced);

    act(() => {
      rerender({ lines: [] });
    });

    expect(result.current.result).toBeNull();
    // Emptying the cart must not fire a request — priceCartRequestSchema requires >=1 line.
    expect(mockedApiRequest).toHaveBeenCalledTimes(1);
  });

  it('debounces a subsequent line change by ~300ms', async () => {
    vi.useFakeTimers();
    try {
      const line = makeLine();
      mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });

      const { rerender } = renderHook(({ lines }: { lines: CartLine[] }) => usePricedCart(lines, { hydrated: true }), {
        initialProps: { lines: [line] },
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(mockedApiRequest).toHaveBeenCalledTimes(1); // immediate first fire

      const line2 = makeLine({ quantity: 2 });
      mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line2, 50) });
      act(() => {
        rerender({ lines: [line2] });
      });
      expect(mockedApiRequest).toHaveBeenCalledTimes(1); // not yet — debounced

      await act(async () => {
        await vi.advanceTimersByTimeAsync(299);
      });
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2);
      });
      expect(mockedApiRequest).toHaveBeenCalledTimes(2);
    } finally {
      vi.useRealTimers();
    }
  });

  it('retains the last good result while a re-price is pending (no flicker to null)', async () => {
    vi.useFakeTimers();
    try {
      const line = makeLine();
      const priced = pricedCartFor(line, 25);
      mockedApiRequest.mockResolvedValue({ ok: true, data: priced });

      const { result, rerender } = renderHook(({ lines }: { lines: CartLine[] }) => usePricedCart(lines, { hydrated: true }), {
        initialProps: { lines: [line] },
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(result.current.result).toEqual(priced);

      const pending = deferred<ApiResult<PricedCart>>();
      mockedApiRequest.mockReturnValueOnce(pending.promise);
      const line2 = makeLine({ quantity: 2 });
      act(() => {
        rerender({ lines: [line2] });
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300);
      });

      // Still pending, but the previous total must still be showing.
      expect(result.current.isPending).toBe(true);
      expect(result.current.result).toEqual(priced);

      const priced2 = pricedCartFor(line2, 50);
      await act(async () => {
        pending.resolve({ ok: true, data: priced2 });
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(result.current.result).toEqual(priced2);
      expect(result.current.isPending).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('is pending from an edit through the debounce, until the fresh price arrives (#299)', async () => {
    vi.useFakeTimers();
    try {
      const line = makeLine();
      mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });
      const { result, rerender } = renderHook(({ lines }: { lines: CartLine[] }) => usePricedCart(lines, { hydrated: true }), {
        initialProps: { lines: [line] },
      });
      await act(async () => {
        await Promise.resolve();
      });
      expect(result.current.isPending).toBe(false);

      const line2 = makeLine({ quantity: 2 });
      const priced2 = pricedCartFor(line2, 50);
      mockedApiRequest.mockResolvedValue({ ok: true, data: priced2 });
      act(() => {
        rerender({ lines: [line2] });
      });
      expect(result.current.isPending).toBe(true); // scheduled, not yet sent

      await act(async () => {
        await vi.advanceTimersByTimeAsync(299);
      });
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);
      expect(result.current.isPending).toBe(true);

      await act(async () => {
        await vi.advanceTimersByTimeAsync(2);
      });
      expect(result.current.result).toEqual(priced2);
      expect(result.current.isPending).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('never renders an edited cart as priced: the render that carries the edit is already pending (#299)', async () => {
    const line = makeLine();
    const first = [line];
    const edited = [makeLine({ quantity: 2 })];
    mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });
    const settledRenders: CartLine[][] = [];
    const { rerender } = renderHook(({ lines }: { lines: CartLine[] }) => {
      const priced = usePricedCart(lines, { hydrated: true });
      if (!priced.isPending) settledRenders.push(lines);
      return priced;
    }, { initialProps: { lines: first } });
    await flushMicrotasks();
    expect(settledRenders).toContain(first);

    mockedApiRequest.mockReturnValue(deferred<ApiResult<PricedCart>>().promise); // the re-price never answers
    act(() => {
      rerender({ lines: edited });
    });
    expect(settledRenders).not.toContain(edited);
  });

  it('is not pending when an edit leaves nothing to price: an empty cart or an incomplete address (#299)', async () => {
    const line = makeLine();
    const lines = [line];
    const shipping = { province: 'Ho Chi Minh City', district: 'District 1' };
    mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });
    const { result, rerender } = renderHook(
      (props: { lines: CartLine[]; shipping: { province: string; district: string } | null }) =>
        usePricedCart(props.lines, { hydrated: true, shipping: props.shipping }),
      { initialProps: { lines, shipping: shipping as { province: string; district: string } | null } },
    );
    await flushMicrotasks();

    // An edit that schedules a re-price, then the address is cleared inside the debounce.
    act(() => {
      rerender({ lines, shipping: { ...shipping, district: 'District 2' } });
    });
    expect(result.current.isPending).toBe(true);
    act(() => {
      rerender({ lines, shipping: null });
    });
    expect(result.current).toMatchObject({ isPending: false, result: null });

    act(() => {
      rerender({ lines: [], shipping });
    });
    expect(result.current).toMatchObject({ isPending: false, result: null });

    // The same cart and address come back: a fresh load, pending until its own response arrives.
    mockedApiRequest.mockReturnValue(deferred<ApiResult<PricedCart>>().promise);
    act(() => {
      rerender({ lines, shipping });
    });
    expect(result.current.isPending).toBe(true);
  });

  describe('retry (#299)', () => {
    it('re-sends the last request at once after a failure, pending while in flight, and a success clears isError', async () => {
      const line = makeLine();
      mockedApiRequest.mockResolvedValueOnce({ ok: false, error: { code: 'internal', message: 'x' } } as ApiResult<PricedCart>);
      const lines = [line];
      const { result } = renderHook(() => usePricedCart(lines, { hydrated: true }));
      await flushMicrotasks();
      expect(result.current.isError).toBe(true);
      expect(result.current.isPending).toBe(false);

      const d = deferred<ApiResult<PricedCart>>();
      mockedApiRequest.mockReturnValueOnce(d.promise);
      act(() => result.current.retry());
      expect(mockedApiRequest).toHaveBeenCalledTimes(2); // no debounce
      expect(mockedApiRequest.mock.calls[1][1]?.body).toEqual(mockedApiRequest.mock.calls[0][1]?.body);
      expect(result.current.isPending).toBe(true);

      await act(async () => { d.resolve({ ok: true, data: pricedCartFor(line, 25) }); await Promise.resolve(); await Promise.resolve(); });
      expect(result.current.isError).toBe(false);
      expect(result.current.isPending).toBe(false);
      expect(result.current.result).toEqual(pricedCartFor(line, 25));
    });

    it('drops the response of the request a retry superseded', async () => {
      const line = makeLine();
      const dA = deferred<ApiResult<PricedCart>>();
      const dB = deferred<ApiResult<PricedCart>>();
      mockedApiRequest.mockReturnValueOnce(dA.promise).mockReturnValueOnce(dB.promise);
      const lines = [line];
      const { result } = renderHook(() => usePricedCart(lines, { hydrated: true }));
      act(() => result.current.retry());
      await act(async () => { dB.resolve({ ok: true, data: pricedCartFor(line, 999) }); await Promise.resolve(); await Promise.resolve(); });
      await act(async () => { dA.resolve({ ok: true, data: pricedCartFor(line, 25) }); await Promise.resolve(); await Promise.resolve(); });
      expect(result.current.result).toEqual(pricedCartFor(line, 999));
    });

    it('prices nothing for an empty cart or an incomplete address', () => {
      const empty = renderHook(() => usePricedCart([], { hydrated: true }));
      act(() => empty.result.current.retry());
      const lines = [makeLine()];
      const noAddress = renderHook(() => usePricedCart(lines, { hydrated: true, shipping: null }));
      act(() => noAddress.result.current.retry());
      expect(mockedApiRequest).not.toHaveBeenCalled();
    });
  });

  it('drops a late (out-of-order) response and keeps the newer request\'s result', async () => {
    vi.useFakeTimers();
    try {
      const lineA = makeLine();
      const dA = deferred<ApiResult<PricedCart>>();
      mockedApiRequest.mockReturnValueOnce(dA.promise);

      const { result, rerender } = renderHook(({ lines }: { lines: CartLine[] }) => usePricedCart(lines, { hydrated: true }), {
        initialProps: { lines: [lineA] },
      });
      // Request A fires immediately (first fire, no debounce).
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);

      // Mutation B happens before A resolves.
      const lineB = makeLine({ quantity: 2 });
      const dB = deferred<ApiResult<PricedCart>>();
      mockedApiRequest.mockReturnValueOnce(dB.promise);
      act(() => {
        rerender({ lines: [lineB] });
      });
      await act(async () => {
        await vi.advanceTimersByTimeAsync(300); // debounce elapses, request B fires
      });
      expect(mockedApiRequest).toHaveBeenCalledTimes(2);

      const resultA = pricedCartFor(lineA, 25);
      const resultB = pricedCartFor(lineB, 999); // distinct value, easy to identify

      // B resolves first (the normal case: B was requested more recently but
      // networks don't guarantee order, and here it simply answers sooner).
      await act(async () => {
        dB.resolve({ ok: true, data: resultB });
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(result.current.result).toEqual(resultB);

      // A resolves LATE, after B. A correct implementation must ignore it.
      await act(async () => {
        dA.resolve({ ok: true, data: resultA });
        await Promise.resolve();
        await Promise.resolve();
      });
      expect(result.current.result).toEqual(resultB); // NOT resultA
    } finally {
      vi.useRealTimers();
    }
  });

  describe('guest -> member cart merge (spec §9)', () => {
    it('re-fires immediately, with no debounce, when sessionStatus changes with the same lines', async () => {
      const line = makeLine();
      const lines = [line]; // stable reference — only sessionStatus changes below
      mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });

      const { rerender } = renderHook(
        ({ sessionStatus }: { sessionStatus: SessionStatus }) => usePricedCart(lines, { hydrated: true, sessionStatus }),
        { initialProps: { sessionStatus: 'anonymous' as SessionStatus } },
      );
      await flushMicrotasks();
      expect(mockedApiRequest).toHaveBeenCalledTimes(1); // first fire

      act(() => {
        rerender({ sessionStatus: 'authenticated' });
      });
      // Immediate — not sitting through the 300ms debounce like a line edit would.
      expect(mockedApiRequest).toHaveBeenCalledTimes(2);
    });

    it('does not re-fire on a rerender where sessionStatus is unchanged', async () => {
      const line = makeLine();
      const lines = [line]; // stable reference
      mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });

      const { rerender } = renderHook(
        ({ sessionStatus }: { sessionStatus: SessionStatus }) => usePricedCart(lines, { hydrated: true, sessionStatus }),
        { initialProps: { sessionStatus: 'anonymous' as SessionStatus } },
      );
      await flushMicrotasks();
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);

      act(() => {
        rerender({ sessionStatus: 'anonymous' });
      });
      await flushMicrotasks();
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);
    });

    it('login with an empty guest cart does not fire or error', async () => {
      const { result, rerender } = renderHook(
        ({ sessionStatus }: { sessionStatus: SessionStatus }) => usePricedCart([], { hydrated: true, sessionStatus }),
        { initialProps: { sessionStatus: 'anonymous' as SessionStatus } },
      );
      expect(result.current.result).toBeNull();

      act(() => {
        rerender({ sessionStatus: 'authenticated' });
      });

      expect(mockedApiRequest).not.toHaveBeenCalled();
      expect(result.current.result).toBeNull();
    });

    it('omitting sessionStatus (existing callers) never triggers the session-change branch', async () => {
      const line = makeLine();
      const lines = [line]; // stable reference — this rerender changes nothing
      mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });

      const { rerender } = renderHook(() => usePricedCart(lines, { hydrated: true }), { initialProps: {} });
      await flushMicrotasks();
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);

      // Same lines, same (absent) sessionStatus — a plain rerender must not re-fire.
      act(() => {
        rerender({});
      });
      await flushMicrotasks();
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);
    });
  });

  describe('checkout price preview — shipping-aware address quoting (M5.4, issue #21)', () => {
    it('never fires while shipping is null (address not complete enough to quote yet)', () => {
      const lines = [makeLine()];
      const { result } = renderHook(() => usePricedCart(lines, { hydrated: true, shipping: null }));
      expect(mockedApiRequest).not.toHaveBeenCalled();
      expect(result.current.result).toBeNull();
    });

    it('omitting shipping entirely (the cart page) never engages this gating', async () => {
      const line = makeLine();
      mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });
      renderHook(() => usePricedCart([line], { hydrated: true }));
      await flushMicrotasks();
      expect(mockedApiRequest).toHaveBeenCalledTimes(1);
    });

    it('fires immediately, with no debounce, the first time the address becomes complete', async () => {
      const line = makeLine();
      const lines = [line]; // stable reference — only `shipping` changes below
      const priced = pricedCartFor(line, 25);
      mockedApiRequest.mockResolvedValue({ ok: true, data: priced });

      const { result, rerender } = renderHook(
        ({ shipping }: { shipping: { province: string; district: string } | null }) =>
          usePricedCart(lines, { hydrated: true, shipping }),
        { initialProps: { shipping: null as { province: string; district: string } | null } },
      );
      expect(mockedApiRequest).not.toHaveBeenCalled();

      act(() => {
        rerender({ shipping: { province: 'Ho Chi Minh City', district: 'District 1' } });
      });
      await flushMicrotasks();

      expect(mockedApiRequest).toHaveBeenCalledTimes(1);
      expect(result.current.result).toEqual(priced);
      const [, init] = mockedApiRequest.mock.calls[0];
      expect((init?.body as { shipping?: unknown }).shipping).toEqual({
        province: 'Ho Chi Minh City', district: 'District 1',
      });
    });

    it('debounces a subsequent address-field change by ~300ms', async () => {
      vi.useFakeTimers();
      try {
        const line = makeLine();
        const lines = [line]; // stable reference — only `shipping` changes below
        mockedApiRequest.mockResolvedValue({ ok: true, data: pricedCartFor(line, 25) });

        const { rerender } = renderHook(
          ({ shipping }: { shipping: { province: string; district: string } }) =>
            usePricedCart(lines, { hydrated: true, shipping }),
          { initialProps: { shipping: { province: 'Ho Chi Minh City', district: 'District 1' } } },
        );
        await act(async () => { await Promise.resolve(); });
        expect(mockedApiRequest).toHaveBeenCalledTimes(1); // immediate first fire

        act(() => {
          rerender({ shipping: { province: 'Ho Chi Minh City', district: 'District 2' } });
        });
        expect(mockedApiRequest).toHaveBeenCalledTimes(1); // not yet — debounced

        await act(async () => { await vi.advanceTimersByTimeAsync(299); });
        expect(mockedApiRequest).toHaveBeenCalledTimes(1);

        await act(async () => { await vi.advanceTimersByTimeAsync(2); });
        expect(mockedApiRequest).toHaveBeenCalledTimes(2);
      } finally {
        vi.useRealTimers();
      }
    });

    it('clears to null (pending), not the previous total, when the address becomes incomplete again', async () => {
      const line = makeLine();
      const lines = [line]; // stable reference — only `shipping` changes below
      const priced = pricedCartFor(line, 25);
      mockedApiRequest.mockResolvedValue({ ok: true, data: priced });

      const { result, rerender } = renderHook(
        ({ shipping }: { shipping: { province: string; district: string } | null }) =>
          usePricedCart(lines, { hydrated: true, shipping }),
        {
          initialProps: {
            shipping: { province: 'Ho Chi Minh City', district: 'District 1' } as { province: string; district: string } | null,
          },
        },
      );
      await flushMicrotasks();
      expect(result.current.result).toEqual(priced);

      act(() => {
        rerender({ shipping: null }); // shopper cleared the district field
      });

      expect(result.current.result).toBeNull();
    });
  });
});
