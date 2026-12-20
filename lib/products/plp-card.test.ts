import { describe, it, expect } from 'vitest';
import { FILTER_GROUP_IDS, type Product } from '@/lib/api/schemas/catalog';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { CARD_VIEWS, buyBoxSpecLine, cardImage, showQuizCard, specLine } from './plp-card';
import { en } from '@/lib/i18n/dictionaries/en';
import { readListing } from './listing-url';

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

describe('showQuizCard, the quiz card’s hide rule on the list (spec #365)', () => {
  const at = (query: string) => readListing(new URLSearchParams(query));
  const shown = (query: string, total = 20, dismissed = false) => showQuizCard(at(query), total, dismissed);

  it('shows on a list of six or more, with at most one filter group on', () => {
    expect(shown('', 6)).toBe(true);
    expect(shown('color=brown,black&sort=newest&view=eye&page=2')).toBe(true);
  });

  it.each(FILTER_GROUP_IDS.flatMap((a, i) => FILTER_GROUP_IDS.slice(i + 1).map((b) => [a, b])))(
    'leaves the card out with two groups on: %s and %s', (a, b) => {
      expect(shown(`${a}=x&${b}=y`)).toBe(false);
    },
  );

  it('counts the power as no filter group, and a malformed value as none', () => {
    expect(shown('color=brown&rx=-2.5,-3')).toBe(true);
    expect(shown('color=brown&page=abc&show=24&quiz=a')).toBe(true);
  });

  it('leaves the card out with a total under six', () => {
    expect(shown('', 5)).toBe(false);
    expect(shown('', 0)).toBe(false);
  });

  it('leaves the card out with q=, but not with blank words', () => {
    expect(shown('q=nâu')).toBe(false);
    expect(shown('q=%20')).toBe(true);
  });

  it('leaves the card out once answered or closed', () => {
    expect(shown('', 20, true)).toBe(false);
  });

  it('leaves it out for every condition together, and for any one of them alone', () => {
    const conditions = { groups: 'color=a&replacement=b', q: 'q=lens' } as const;
    expect(showQuizCard(at(`${conditions.groups}&${conditions.q}`), 3, true)).toBe(false);
    expect(shown(conditions.groups)).toBe(false);
    expect(shown(conditions.q)).toBe(false);
    expect(shown('', 3)).toBe(false);
    expect(shown('', 20, true)).toBe(false);
    expect(shown('')).toBe(true);
  });
});
