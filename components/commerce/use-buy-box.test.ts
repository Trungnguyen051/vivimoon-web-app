import { describe, it, expect } from 'vitest';
import { startingPowers, lineRx } from './use-buy-box';
import { lineKey } from '@/lib/cart/line-key';

const powers = [
  { sph: 0, available: false },
  { sph: -0.5, available: true },
  { sph: -2.5, available: true },
  { sph: -3.5, available: false },
];

describe('startingPowers (spec #384, designer answer 18)', () => {
  it('chooses nothing with no Default Rx', () => {
    expect(startingPowers(powers, null)).toEqual({ left: null, right: null });
  });

  it('starts each eye on its saved power when that is an available chip', () => {
    expect(startingPowers(powers, { left: -2.5, right: -0.5 })).toEqual({ left: -2.5, right: -0.5 });
  });

  it('chooses nothing for an eye whose saved power is not available or not offered', () => {
    expect(startingPowers(powers, { left: -3.5, right: -2.5 })).toEqual({ left: null, right: -2.5 });
    expect(startingPowers(powers, { left: -2.5, right: -6 })).toEqual({ left: -2.5, right: null });
  });

  it('reads a saved 0 as no power saved for that eye, even when 0 is on offer', () => {
    const withZero = powers.map((p) => ({ ...p, available: true }));
    expect(startingPowers(withZero, { left: 0, right: -2.5 })).toEqual({ left: null, right: -2.5 });
  });

  it('chooses nothing when nothing is available or the read lists no power', () => {
    expect(startingPowers(powers.map((p) => ({ ...p, available: false })), { left: -2.5, right: -2.5 })).toEqual({ left: null, right: null });
    expect(startingPowers([], null)).toEqual({ left: null, right: null });
  });
});

describe('lineRx (spec #384)', () => {
  it('feeds lineKey the same numbers as before the chips', () => {
    expect(lineKey('v1', lineRx('pair', -2.5, -3))).toBe('v1~sph.-3.00~sph.-2.50');
    expect(lineKey('v1', lineRx('single', -2.5, -3))).toBe('v1~single~sph.-2.50');
  });

  it('is none while a power the unit needs is missing: both eyes for a pair, the left value for one lens', () => {
    expect(lineRx('pair', -2.5, null)).toBeUndefined();
    expect(lineRx('pair', null, -3)).toBeUndefined();
    expect(lineRx('single', null, -3)).toBeUndefined();
    expect(lineRx('single', -2.5, null)).toEqual({ sph: -2.5 });
    expect(lineRx('pair', 0, 0)).toEqual({ sameBothEyes: false, left: { sph: 0 }, right: { sph: 0 } });
  });
});
