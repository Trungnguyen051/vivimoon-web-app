import { describe, it, expect } from 'vitest';
import { startingPowers, lineRx } from './use-buy-box';
import { lineKey } from '@/lib/cart/line-key';

const powers = [
  { sph: 0, available: false },
  { sph: -0.5, available: true },
  { sph: -2.5, available: true },
  { sph: -3.5, available: false },
];

describe('startingPowers (spec #384)', () => {
  it('starts both eyes on the first available power with no Default Rx', () => {
    expect(startingPowers(powers, null)).toEqual({ left: -0.5, right: -0.5 });
  });

  it('starts each eye on its saved power when that is an available chip', () => {
    expect(startingPowers(powers, { left: -2.5, right: -0.5 })).toEqual({ left: -2.5, right: -0.5 });
  });

  it('starts an eye on the first available power when its saved power is not available or not offered', () => {
    expect(startingPowers(powers, { left: -3.5, right: -6 })).toEqual({ left: -0.5, right: -0.5 });
  });

  it('starts on the first chip when nothing is available, and on 0 when the read lists none', () => {
    expect(startingPowers(powers.map((p) => ({ ...p, available: false })), { left: -2.5, right: -2.5 })).toEqual({ left: 0, right: 0 });
    expect(startingPowers([], null)).toEqual({ left: 0, right: 0 });
  });
});

describe('lineRx (spec #384)', () => {
  it('feeds lineKey the same numbers as before the chips', () => {
    expect(lineKey('v1', lineRx('pair', -2.5, -3))).toBe('v1~sph.-3.00~sph.-2.50');
    expect(lineKey('v1', lineRx('single', -2.5, -3))).toBe('v1~single~sph.-2.50');
  });
});
