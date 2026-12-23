import { describe, it, expect } from 'vitest';
import type { Product } from '@/lib/api/schemas/catalog';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { CARD_VIEWS, buyBoxSpecLine, cardImage, specLine } from './plp-card';
import { en } from '@/lib/i18n/dictionaries/en';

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

describe('buyBoxSpecLine (spec #384)', () => {
  const lens = { ...product, productLine: 'coMau', soldCount: 3200 } as Product;

  it('is the card\'s spec line, then "Đã bán {n}" when the lens has a sold count, in every locale', () => {
    expect(buyBoxSpecLine(lens, vi, 'vi')).toBe('Khoá ẩm • 1 tháng • GDIA 13.3 • Đã bán 3,2k');
    expect(buyBoxSpecLine(lens, en, 'en')).toBe(`${specLine(lens, en)} • 3.2k sold`);
  });

  it('stops at the card\'s line when the lens has no sold count', () => {
    expect(buyBoxSpecLine({ ...lens, soldCount: undefined }, vi, 'vi')).toBe('Khoá ẩm • 1 tháng • GDIA 13.3');
  });
});

describe('cardImage', () => {
  it('takes each view from the pictures the lens carries', () => {
    const carried = { ...product, cardImages: { closeUp: '/c.jpg', eye: '/e.jpg', face: '/f.jpg' } };
    expect(CARD_VIEWS.map((view) => cardImage(carried, view))).toEqual(['/c.jpg', '/e.jpg', '/f.jpg']);
  });

  it("falls back to the lens's own first picture for a view it has none for", () => {
    expect(CARD_VIEWS.map((view) => cardImage(product, view))).toEqual(['/a.jpg', '/a.jpg', '/a.jpg']);
    expect(cardImage({ ...product, cardImages: { eye: '/e.jpg' } }, 'face')).toBe('/a.jpg');
  });
});
