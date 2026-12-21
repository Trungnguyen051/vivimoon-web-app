import { describe, it, expect } from 'vitest';
import { freeShippingSchema, pricedCartSchema, voucherSchema } from './cart';

const voucher = { code: 'VIVI10', title: 't', description: 'd', type: 'percent', value: 10, expiresAt: '2099-01-01T00:00:00.000Z', status: 'active' } as const;
const priced = { lines: [], unavailableLines: [], subtotal: 0, discount: 0, appliedVouchers: [], shipping: 0, total: 0 };

describe('the voucher card fields (spec #399)', () => {
  it('a voucher parses without usable and missing, and with them', () => {
    expect(voucherSchema.safeParse(voucher).success).toBe(true);
    expect(voucherSchema.safeParse({ ...voucher, usable: false, missing: 40_000 }).success).toBe(true);
  });

  it.each([0, -1, 2.5, '5'])('rejects a voucher missing amount of %j', (missing) => {
    expect(voucherSchema.safeParse({ ...voucher, missing }).success).toBe(false);
  });

  it('an amount missing only goes with usable: false', () => {
    expect(voucherSchema.safeParse({ ...voucher, missing: 40_000 }).success).toBe(false);
    expect(voucherSchema.safeParse({ ...voucher, usable: true, missing: 40_000 }).success).toBe(false);
  });

  it('freeShipping cannot be missing more than its threshold', () => {
    expect(freeShippingSchema.safeParse({ threshold: 300_000, missing: 300_000 }).success).toBe(true);
    expect(freeShippingSchema.safeParse({ threshold: 300_000, missing: 300_001 }).success).toBe(false);
  });

  it('freeShipping needs both figures, both positive whole numbers', () => {
    expect(freeShippingSchema.safeParse({ threshold: 300_000, missing: 110_000 }).success).toBe(true);
    for (const bad of [{ threshold: 300_000 }, { missing: 1 }, { threshold: 0, missing: 1 }, { threshold: 300_000, missing: 0 }, { threshold: 3.5, missing: 1 }]) {
      expect(freeShippingSchema.safeParse(bad).success, JSON.stringify(bad)).toBe(false);
    }
  });

  it('a response parses with and without freeShipping', () => {
    expect(pricedCartSchema.safeParse(priced).success).toBe(true);
    expect(pricedCartSchema.safeParse({ ...priced, freeShipping: { threshold: 300_000, missing: 1 } }).success).toBe(true);
    expect(pricedCartSchema.safeParse({ ...priced, freeShipping: { threshold: 300_000, missing: -1 } }).success).toBe(false);
  });
});

describe('productDiscount (spec #399)', () => {
  it('is optional, a whole number and not negative', () => {
    expect(pricedCartSchema.safeParse(priced).success).toBe(true);
    expect(pricedCartSchema.safeParse({ ...priced, productDiscount: 20_000 }).success).toBe(true);
    for (const bad of [-1, 1.5, '1']) expect(pricedCartSchema.safeParse({ ...priced, productDiscount: bad }).success, String(bad)).toBe(false);
  });
});
