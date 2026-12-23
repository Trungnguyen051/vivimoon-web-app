import { expect, expectTypeOf, it } from 'vitest';
import type { Voucher } from '@/lib/api/schemas/cart';
import { goodsPaid, type AnalyticsEvent, type Ga4Item } from './events';

type KeysOf<T> = T extends unknown ? keyof T : never;

// Checked by `npm run typecheck`. A new field stops here: none may hold a name, phone, email, address or lens power (#549).
it('an event says nothing about who the shopper is or what they see with', () => {
  expectTypeOf<KeysOf<AnalyticsEvent['params']>>().toEqualTypeOf<'item_list_id' | 'items' | 'currency' | 'value' | 'transaction_id' | 'shipping'>();
  expectTypeOf<keyof Ga4Item>().toEqualTypeOf<'item_id' | 'item_variant' | 'item_name' | 'item_brand' | 'item_category' | 'price' | 'quantity'>();
});

const voucher = (type: Voucher['type'], value: number): Voucher => ({
  code: 'X', title: '', description: '', type, value, expiresAt: '2099-01-01T00:00:00.000Z', status: 'active',
});
// Goods at 295.000 in every row but the last.
it.each([
  ['no Voucher', 295_000, { total: 325_000, shipping: 30_000, appliedVouchers: [] }],
  ['75.000 off the goods', 220_000, { total: 250_000, shipping: 30_000, appliedVouchers: [voucher('fixed', 75_000)] }],
  ['10% off the goods', 265_500, { total: 295_500, shipping: 30_000, appliedVouchers: [voucher('percent', 10)] }],
  ['up to 50.000 off a shipping of 30.000', 295_000, { total: 295_000, shipping: 30_000, appliedVouchers: [voucher('shipping', 50_000)] }],
  ['20.000 off a shipping of 50.000', 295_000, { total: 325_000, shipping: 50_000, appliedVouchers: [voucher('shipping', 20_000)] }],
  ['a shipping Voucher with nothing to take off, and 50.000 off 800.000 for the spend', 750_000, { total: 750_000, shipping: 0, appliedVouchers: [voucher('shipping', 50_000)] }],
])('what was paid for the goods, with %s', (_, paid, totals) => {
  expect(goodsPaid(totals)).toBe(paid);
});
