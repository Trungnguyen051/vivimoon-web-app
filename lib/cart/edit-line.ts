import { isSingleRx, lensesIn, purchaseUnitOf, type PurchaseUnit } from '@/lib/api/schemas/rx';
import type { CartLine } from '@/lib/api/schemas/cart';

export type Eye = 'left' | 'right';

/** The power per eye of a lens line that carries an Rx; a single lens reads as the same power in both. */
export function powersOf(line: CartLine): Record<Eye, number> {
  const rx = line.rx!;
  if (isSingleRx(rx)) return { left: rx.sph, right: rx.sph };
  return { left: rx.left.sph, right: rx.right.sph };
}

/**
 * The line bought in another unit or at other powers. Re-keying and merging is
 * the cart reducer's EDIT. A pair becoming a single keeps the left eye's power,
 * as the buy box does. While a power it needs is not picked, the line carries no
 * Rx. `unitPrice` is a display snapshot (ADR-0003).
 */
export function editLens(line: CartLine, unit: PurchaseUnit, { left, right }: Partial<Record<Eye, number>>): CartLine {
  const pairRx = left === undefined || right === undefined ? undefined : { sameBothEyes: false, left: { sph: left }, right: { sph: right } };
  const singleRx = left === undefined ? undefined : { sph: left };
  return {
    ...line,
    purchaseUnit: unit,
    rx: unit === 'single' ? singleRx : pairRx,
    unitPrice: (line.unitPrice / lensesIn(purchaseUnitOf(line) ?? 'pair')) * lensesIn(unit),
  };
}
