/**
 * Cart domain types. Schemas are the single source of truth (M1 constraint);
 * this module only re-exports them plus the reducer's action union.
 */
export type { CartLine, CartState } from '@/lib/api/schemas/cart';
import type { CartLine } from '@/lib/api/schemas/cart';

/** A line as an order was placed with it: what the cart needs to know it again. */
export type OrderedLine = Pick<CartLine, 'lineKey' | 'addId' | 'boughtCount' | 'quantity'>;

/**
 * Lines are addressed by `lineKey`, never by `variantId` — two lines can share
 * a variant and differ only by prescription (spec §7).
 */
export type CartAction =
  | { type: 'ADD'; line: CartLine }
  | { type: 'UPDATE_QTY'; lineKey: string; quantity: number }
  | { type: 'REMOVE'; lineKey: string }
  /** Replaces a line (new variant, unit or Rx), re-keying it and merging into any identical line. */
  | { type: 'EDIT'; lineKey: string; line: CartLine }
  | { type: 'TICK'; lineKey: string; ticked: boolean }
  | { type: 'TICK_ALL'; ticked: boolean }
  /** Takes out what an order was placed with; the unticked lines and anything added since stay. */
  | { type: 'REMOVE_LINES'; lines: OrderedLine[] }
  | { type: 'CLEAR' };
