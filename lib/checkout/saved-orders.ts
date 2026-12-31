import type { CartLine } from '@/lib/api/schemas/cart';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import { visitStorage } from '@/lib/utils/browser-storage';

const KEY = 'vivimoon-last-order';

/** What checkout leaves in the tab for an order's success page, which counts it and empties the cart. */
export type SavedOrder = {
  /** The Order Code, a secret (ADR 0022): it finds the order and is never sent to Google. */
  orderId: string;
  /** What the server answered, for the `purchase` event. Absent from an entry saved before checkout wrote it. */
  order?: Pick<PaymentOrder, 'id' | 'totals' | 'lines'>;
  /** The lines as the cart had them: the order's own lack the display fields. `taken`: it left the cart with another order. */
  lines: (CartLine & { taken?: true })[];
  isBuyNow?: boolean;
  /** The success page's only way to know a QR order when the server cannot name it. Absent from an entry saved before checkout wrote it. */
  paymentMethod?: unknown;
};

/**
 * The orders placed in this tab and not yet thanked for, newest first: a second one may be placed while the first is unpaid (#562).
 * The shopper can edit storage: anything but an entry with its order's code and a list of lines is left out.
 */
export function savedOrders(): SavedOrder[] {
  try {
    // A tab open since before #562 holds one entry, not a list.
    const saved = [JSON.parse(visitStorage.getItem(KEY) ?? 'null')].flat() as (SavedOrder | null)[];
    return saved.filter((o): o is SavedOrder => typeof o?.orderId === 'string' && Array.isArray(o.lines));
  } catch {
    return [];
  }
}

export function saveOrder(order: SavedOrder) {
  visitStorage.setItem(KEY, JSON.stringify([order, ...savedOrders()]));
}

/** Its success page has counted it, or it is cancelled. */
export function dropSavedOrder(code: string) {
  const rest = savedOrders().filter((o) => o.orderId !== code);
  if (rest.length) visitStorage.setItem(KEY, JSON.stringify(rest));
  else visitStorage.removeItem(KEY);
}

/** Marked, not deleted: the other orders still need these lines for their `purchase`, but a line with that key is now a lens added since (#569). */
export function markLinesTaken(lineKeys: string[]) {
  const orders = savedOrders();
  if (!orders.length) return;
  visitStorage.setItem(KEY, JSON.stringify(orders.map((o) => ({
    ...o, lines: o.lines.map((l) => (lineKeys.includes(l?.lineKey) ? { ...l, taken: true } : l)),
  }))));
}
