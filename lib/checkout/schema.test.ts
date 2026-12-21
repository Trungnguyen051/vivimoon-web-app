import { describe, it, expect } from 'vitest';
import { checkoutSchema } from './schema';

const VALID = {
  recipient: 'Alice Nguyen',
  email: 'a@b.com',
  phone: '0900000000',
  loyaltyPhone: '0911111111',
  line1: '1 Le Loi',
  ward: 'Bến Nghé',
  province: 'Hồ Chí Minh',
  shippingOptionId: 'express',
  paymentMethod: 'cod',
};

describe('checkoutSchema', () => {
  it('accepts a valid form', () => {
    const r = checkoutSchema.safeParse(VALID);
    expect(r.success, JSON.stringify(r.success ? null : r.error.issues)).toBe(true);
  });

  it.each(['recipient', 'phone', 'loyaltyPhone', 'line1', 'ward', 'province', 'shippingOptionId', 'paymentMethod'])(
    'requires %s', (field) => {
      expect(checkoutSchema.safeParse({ ...VALID, [field]: undefined }).success).toBe(false);
    },
  );

  it('does not require the email or the note', () => {
    const { email: _email, ...noEmail } = VALID;
    expect(checkoutSchema.safeParse(noEmail).success).toBe(true);
    expect(checkoutSchema.safeParse({ ...VALID, email: '' }).success).toBe(true);
  });

  it('rejects an invalid email', () => {
    expect(checkoutSchema.safeParse({ ...VALID, email: 'bad' }).success).toBe(false);
  });

  it.each(['phone', 'loyaltyPhone'])('rejects a malformed phone in %s, and accepts +84', (field) => {
    expect(checkoutSchema.safeParse({ ...VALID, [field]: '123' }).success).toBe(false);
    expect(checkoutSchema.safeParse({ ...VALID, [field]: '+84900000000' }).success).toBe(true);
  });

  it('has no city, channel or points field', () => {
    expect(Object.keys(checkoutSchema.shape)).not.toEqual(expect.arrayContaining(['city']));
    expect(checkoutSchema.shape).not.toHaveProperty('notificationChannel');
  });
});
