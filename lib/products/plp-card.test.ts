import { describe, it, expect } from 'vitest';
import { FILTER_GROUP_IDS, type Product } from '@/lib/api/schemas/catalog';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { activeFilterGroups, cardImage, rxPairLabel, showQuizCard, specLine } from './plp-card';

const product = {
  images: ['/a.jpg', '/b.jpg'], replacement: 'monthly',
  specs: { material: 'Hydrogel', waterContent: '', baseCurve: '', diameter: '14.2mm', graphicDiameter: '13.3mm', origin: '' },
} as Product;

describe('specLine', () => {
  it('reads Dòng lens • replacement • GDIA, as drawn', () => {
    expect(specLine({ ...product, productLine: 'coMau' }, vi)).toBe('Khoá ẩm • 1 tháng • GDIA 13.3');
  });

  it('writes "Trong suốt" in place of GDIA for a clear lens', () => {
    expect(specLine({ ...product, productLine: 'trongSuot', specs: { ...product.specs, graphicDiameter: undefined } }, vi))
      .toBe('Khoá ẩm • 1 tháng • Trong suốt');
  });
});

describe('cardImage', () => {
  const gallery = { eye: ['/e.jpg'], face: ['/f.jpg'], withMakeup: [], withoutMakeup: [], byEyeColor: {}, closeUp: ['/c.jpg'] };

  it('takes each view from the gallery', () => {
    expect([cardImage(product, gallery, 'eye'), cardImage(product, gallery, 'face'), cardImage(product, gallery, 'closeUp')])
      .toEqual(['/e.jpg', '/f.jpg', '/c.jpg']);
  });

  it("falls back to the product's own images", () => {
    expect([cardImage(product, undefined, 'eye'), cardImage(product, undefined, 'face'), cardImage(product, undefined, 'closeUp')])
      .toEqual(['/a.jpg', '/b.jpg', '/a.jpg']);
  });
});

describe('quiz card rules', () => {
  it('shows on a plain listing of 6 or more', () => {
    expect(showQuizCard({}, 6)).toBe(true);
    expect(showQuizCard({ sort: 'newest', page: '2', view: 'eye', replacement: 'daily' }, 20)).toBe(true);
  });

  it('hides for a shopper arriving from quiz results', () => {
    expect(showQuizCard({ from: 'quiz' }, 20)).toBe(false);
  });

  it('hides at two filter groups', () => {
    expect(showQuizCard({ replacement: 'daily', color: 'brown' }, 20)).toBe(false);
  });

  it('counts each of the eight filter groups, and Độ, as one group', () => {
    for (const key of FILTER_GROUP_IDS) expect(activeFilterGroups({ [key]: 'a,b' }), key).toBe(1);
    expect(activeFilterGroups(Object.fromEntries(FILTER_GROUP_IDS.map((key) => [key, 'a'])))).toBe(FILTER_GROUP_IDS.length);
    expect(activeFilterGroups({ rx: '-2.50,-3.00' })).toBe(1);
    expect(showQuizCard({ rx: '-2.50,-3.00', price: '0-100k' }, 20)).toBe(false);
  });

  it('counts none of the old params, which mean nothing', () => {
    expect(activeFilterGroups({ minPrice: '1', maxPrice: '2', productLine: 'trongSuot', brandId: 'x', quiz: 'a' })).toBe(0);
  });

  it('does not count a malformed Độ, which filters nothing', () => {
    expect(activeFilterGroups({ rx: 'abc' })).toBe(0);
    expect(activeFilterGroups({ rx: '-2.50' })).toBe(0);
    expect(showQuizCard({ rx: 'abc', price: '0-100k' }, 20)).toBe(true);
  });

  it('reads a repeated param as its first value rather than throwing', () => {
    expect(showQuizCard({ q: ['lens', 'lens'] }, 20)).toBe(false);
    expect(showQuizCard({ q: [' ', 'lens'], rx: ['abc', '-2.50,-3.00'] }, 20)).toBe(true);
    expect(activeFilterGroups({ rx: ['-2.50,-3.00', 'abc'] })).toBe(1);
  });

  it('hides under 6 results', () => {
    expect(showQuizCard({}, 5)).toBe(false);
  });
});

describe('rxPairLabel (#246)', () => {
  it('names each eye, or the pair once when both powers match', () => {
    expect(rxPairLabel('-2.5,-3', vi)).toBe('L -2.50 / R -3.00');
    expect(rxPairLabel('-2.5,-2.5', vi)).toBe('L & R -2.50');
  });
  it('is null without a valid Default Rx', () => {
    expect(rxPairLabel(undefined, vi)).toBeNull();
    expect(rxPairLabel('abc', vi)).toBeNull();
  });
});
