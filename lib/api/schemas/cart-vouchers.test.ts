import { describe, it, expect } from 'vitest';
import { freeShippingSchema, pricedCartSchema, voucherSchema, walletSchema } from './cart';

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

describe('the wallet fields (spec #425, ADR 0041)', () => {
  const usedOn = { orderId: 'o1', orderCode: 'VV001240', usedAt: '2026-11-15T05:00:00.000Z' };

  it('a voucher parses with daysLeft, terms and usedOn, and without them', () => {
    expect(voucherSchema.safeParse({ ...voucher, daysLeft: 2, terms: ['a', 'b'], usedOn }).success).toBe(true);
    expect(voucherSchema.safeParse(voucher).success).toBe(true);
  });

  it.each([{ daysLeft: 0 }, { daysLeft: -1 }, { daysLeft: 1.5 }, { terms: [''] }, { terms: ['a', 'a'] }, { usedOn: { ...usedOn, usedAt: 'yesterday' } }, { usedOn: { ...usedOn, orderId: '' } }])('rejects %j', (extra) => {
    expect(voucherSchema.safeParse({ ...voucher, ...extra }).success).toBe(false);
  });

  it('a wallet needs a count for every tab', () => {
    const wallet = { vouchers: [voucher], counts: { available: 1, used: 0, expired: 0 } };
    expect(walletSchema.safeParse(wallet).success).toBe(true);
    expect(walletSchema.safeParse({ ...wallet, counts: { available: 1, used: 0 } }).success).toBe(false);
    expect(walletSchema.safeParse({ ...wallet, counts: { ...wallet.counts, used: -1 } }).success).toBe(false);
  });
});
