'use client';
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { deviceStorage, visitStorage } from '@/lib/utils/browser-storage';
import { VOUCHER_CODE_MAX } from '@/lib/api/schemas/cart';
import { cartReducer, cartCount, readPersistedLine } from './cart-reducer';
import type { CartLine, CartState, OrderedLine } from './cart.types';

/**
 * Single swap point for the persistence driver (spec §8).
 *
 * localStorage is deliberate: carts survive a browser restart and are shared
 * across tabs, which is standard e-commerce behaviour. sessionStorage was
 * considered and rejected — being per-tab, it silently discards a cart when the
 * tab closes. A browser that blocks storage gets a cart in memory: without a
 * storage, persist adds no `useCartStore.persist` and CartHydrator crashes (#494).
 */
export const CART_STORAGE = createJSONStorage<CartState>(() => deviceStorage);

export interface CartStore extends CartState {
  /**
   * False until rehydrate() has run. Gate cart mutations on this: persist wraps
   * setState, so a write before hydration overwrites the stored cart and merge
   * never gets to union them. CartHydrator flips it on mount.
   */
  hydrated: boolean;
  add: (line: CartLine) => void;
  updateQty: (lineKey: string, quantity: number) => void;
  remove: (lineKey: string) => void;
  edit: (lineKey: string, line: CartLine) => void;
  tick: (lineKey: string, ticked: boolean) => void;
  tickAll: (ticked: boolean) => void;
  /** Takes out what an order was placed with, keeping the unticked lines and anything added since. */
  removeLines: (lines: OrderedLine[]) => void;
  clear: () => void;
  /** The Voucher the shopper picked or typed in the cart; absent = the server's best (GLOSSARY.md "Voucher"). */
  voucherCode?: string;
  setVoucherCode: (code: string | undefined) => void;
  /**
   * Buy Now (spec §10): a single line held outside `lines`, so checkout can
   * read it without ever touching the real cart, and never merged with `lines`
   * through `add`/`cartReducer`. It lasts in this tab until its order is placed
   * or the cart's own "Đặt hàng" clears it, so a reload of checkout keeps the
   * lens. Excluded from `partialize` below: it must not reach a later visit.
   */
  buyNowLine: CartLine | null;
  setBuyNowLine: (line: CartLine) => void;
  clearBuyNowLine: () => void;
}

const BUY_NOW_KEY = 'vivimoon-buy-now';
/** The Buy Now line this tab holds from before a reload; the shopper can edit storage, so anything but a line is none. */
function savedBuyNowLine(): CartLine | null {
  try {
    return readPersistedLine(JSON.parse(visitStorage.getItem(BUY_NOW_KEY) ?? 'null'));
  } catch {
    return null;
  }
}

/** Folds any lines already in memory into the persisted cart. */
function mergeLines(persisted: CartState, currentLines: CartLine[]): CartState {
  return currentLines.reduce<CartState>((state, line) => cartReducer(state, { type: 'ADD', line }), persisted);
}

/** Emptying the cart ends the picked voucher with it, as `clear` does (#402). */
const emptied = (s: CartState): CartState & { voucherCode?: undefined } => (s.lines.length === 0 ? { ...s, voucherCode: undefined } : s);

export const useCartStore = create<CartStore>()(
  persist(
    (set) => ({
      lines: [],
      hydrated: false,
      // Only tells two addings of one key apart, so it need not be unguessable; `crypto.randomUUID` is missing on plain http.
      add: (line) => set((s) => cartReducer(s, { type: 'ADD', line: { ...line, addId: Math.random().toString(36).slice(2) } })),
      updateQty: (lineKey, quantity) => set((s) => cartReducer(s, { type: 'UPDATE_QTY', lineKey, quantity })),
      remove: (lineKey) => set((s) => emptied(cartReducer(s, { type: 'REMOVE', lineKey }))),
      edit: (lineKey, line) => set((s) => cartReducer(s, { type: 'EDIT', lineKey, line })),
      tick: (lineKey, ticked) => set((s) => cartReducer(s, { type: 'TICK', lineKey, ticked })),
      tickAll: (ticked) => set((s) => cartReducer(s, { type: 'TICK_ALL', ticked })),
      // An already empty cart may hold a voucher picked for the next one (#653).
      removeLines: (lines) => set((s) => (s.lines.length === 0 ? s : emptied(cartReducer(s, { type: 'REMOVE_LINES', lines })))),
      clear: () => set((s) => ({ ...cartReducer(s, { type: 'CLEAR' }), voucherCode: undefined })),
      voucherCode: undefined,
      setVoucherCode: (voucherCode) => set({ voucherCode }),
      buyNowLine: null,
      setBuyNowLine: (line) => {
        visitStorage.setItem(BUY_NOW_KEY, JSON.stringify(line));
        set({ buyNowLine: line });
      },
      clearBuyNowLine: () => {
        visitStorage.removeItem(BUY_NOW_KEY);
        set({ buyNowLine: null });
      },
    }),
    {
      name: 'vivimoon-cart',
      storage: CART_STORAGE,
      // Nothing is READ until rehydrate() runs, which avoids an SSR/client
      // mismatch. It does not stop writes: persist wraps setState
      // unconditionally, so every mutation persists either way.
      skipHydration: true,
      // `hydrated` is runtime-only; persisting it would restore a stale true.
      // The picked voucher is kept so it survives a reload on the way to checkout (ADR-0038); the cart clears it when the backend refuses it.
      partialize: (s) => ({ lines: s.lines, unticked: s.unticked, voucherCode: s.voucherCode }) as CartState,
      // Once: a set writes the cart to storage, and a later read of another tab's cart (CartHydrator) must not write.
      onRehydrateStorage: () => () => {
        if (!useCartStore.getState().hydrated) useCartStore.setState((s) => ({ hydrated: true, buyNowLine: s.buyNowLine ?? savedBuyNowLine() }));
      },
      /**
       * zustand's default merge would replace in-memory lines with the stored
       * ones, silently discarding anything added between mount and rehydrate.
       * Fold them together through cartReducer instead, so quantities merge by
       * lineKey and no add is lost to the race.
       *
       * That fold is only ever right while the race is still open. `hydrated`
       * is what closes it: once it is true, `current.lines` *is* the stored
       * cart, and folding it into itself sums every quantity with its own —
       * the cart doubled on every rehydrate until the badge read 2^48 (#75).
       * CartHydrator rehydrates from an effect, which StrictMode runs twice,
       * so this was reached on the very first load in development.
       *
       * After hydration the stored cart simply wins. That is also the right
       * answer across tabs: another tab's change is adopted rather than added
       * to whatever this one was holding.
       */
      merge: (persisted, current) => {
        const saved = persisted as (Partial<CartState> & { voucherCode?: unknown }) | undefined;
        const stored = saved?.lines;
        const persistedLines = Array.isArray(stored)
          ? stored.map(readPersistedLine).filter((line) => line !== null)
          : [];
        const unticked = Array.isArray(saved?.unticked) ? saved.unticked.filter((k): k is string => typeof k === 'string') : [];
        // Device storage is untrusted: anything but a code the server can read is no pick. A longer one would refuse the whole price, at every visit.
        const code = saved?.voucherCode;
        const storedCode = typeof code === 'string' && code && code.length <= VOUCHER_CODE_MAX ? code : undefined;
        if (current.hydrated) return { ...current, lines: persistedLines, unticked, voucherCode: storedCode };
        return { ...current, ...mergeLines({ lines: persistedLines, unticked }, current.lines), voucherCode: current.voucherCode ?? storedCode };
      },
    },
  ),
);

/** Total item count across lines, for the header badge. */
export const selectCartCount = (s: CartStore): number => cartCount(s);
