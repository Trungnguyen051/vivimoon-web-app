import { describe, it, expect } from 'vitest';
import {
  FILTER_GROUP_IDS, LISTING_SORTS, filterGroupSchema, parseProductQueryLoose, productQuerySchema,
  productDetailsSchema, productSchema, reviewSchema, variantSchema,
} from './catalog';
import { products } from '@/content/mock';

// productLine: 'trongSuot' as the baseline so most tests don't have to think
// about the colored-requires-graphicDiameter invariant; tests that care set
// productLine explicitly.
const validProduct = {
  id: 'p1', slug: 'aqua', name: 'Aqua', brandId: 'b1', brandName: 'Brand',
  productLine: 'trongSuot', replacement: 'daily', description: 'd', images: ['/a.jpg'],
  badges: ['new'],
  specs: {
    material: 'Hydrogel', waterContent: '38%', baseCurve: '8.6mm',
    diameter: '14.2mm', origin: 'M',
  },
  variants: [{
    id: 'v1', sku: 'S1', price: 250000,
    currency: 'VND', stock: 5,
  }],
  rating: 4.5, reviewCount: 10,
};

describe('productSchema', () => {
  it('takes a Gift Box whose items each carry their own id, and refuses one whose ids repeat (#388)', () => {
    const item = (id: string) => ({ id, text: { vi: 'Khay', en: 'Case' } });
    const giftBox = { title: { vi: 'Quà', en: 'Gift' }, image: '/g.png', items: [item('a'), item('b')] };
    expect(productSchema.parse({ ...validProduct, giftBox }).giftBox?.items.map((i) => i.id)).toEqual(['a', 'b']);
    expect(() => productSchema.parse({ ...validProduct, giftBox: { ...giftBox, items: [item('a'), item('a')] } })).toThrow();
    expect(() => productSchema.parse({ ...validProduct, giftBox: { ...giftBox, items: [] } })).toThrow();
  });

  it('takes FAQ entries that each carry an id, and refuses ids that repeat', () => {
    const entry = (id: string) => ({ id, question: { vi: 'Hỏi', en: 'Q' }, answer: { vi: 'Đáp', en: 'A' } });
    expect(productSchema.parse({ ...validProduct, faq: [entry('a'), entry('b')] }).faq?.map((e) => e.id)).toEqual(['a', 'b']);
    expect(productSchema.safeParse({ ...validProduct, faq: [entry('a'), entry('a')] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, faq: [{ question: { vi: 'Hỏi', en: 'Q' }, answer: { vi: 'Đáp', en: 'A' } }] }).success).toBe(false);
  });

  it('refuses a gallery that repeats a picture: its thumbnails key on the picture', () => {
    expect(productSchema.safeParse({ ...validProduct, images: ['/a.jpg', '/a.jpg'] }).success).toBe(false);
  });

  it('refuses a Gift Box or a description whose picture is empty', () => {
    const giftBox = { title: { vi: 'Quà', en: 'Gift' }, image: '', items: [{ id: 'a', text: { vi: 'Khay', en: 'Case' } }] };
    expect(productSchema.safeParse({ ...validProduct, giftBox }).success).toBe(false);
    const details = products.find((p) => p.details)!.details!;
    expect(productDetailsSchema.safeParse({ ...details, image: '' }).success).toBe(false);
  });

  it('takes makeup tones and buyers\' photos that each carry an id, and refuses ids that repeat (#391)', () => {
    const tone = (id: string) => ({ id, title: { vi: 'Tự nhiên', en: 'Natural' }, text: { vi: 'Lens', en: 'Lens' }, image: '/t.png' });
    const photo = (id: string) => ({ id, image: '/p.jpg' });
    const parsed = productSchema.parse({ ...validProduct, makeupTones: [tone('a'), tone('b')], buyerPhotos: [photo('a'), photo('b')] });
    expect([parsed.makeupTones?.map((t) => t.id), parsed.buyerPhotos?.map((p) => p.id)]).toEqual([['a', 'b'], ['a', 'b']]);
    expect(productSchema.safeParse({ ...validProduct, makeupTones: [tone('a'), tone('a')] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, buyerPhotos: [photo('a'), photo('a')] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, makeupTones: [{ tone: 'peach', image: '/t.png' }] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, buyerPhotos: [{ id: 'a', image: '' }] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, makeupTones: [{ ...tone('a'), image: '' }] }).success).toBe(false);
  });

  it('reads powers in order, each an sph of 0 or below and whether it can be bought now (spec #384)', () => {
    const powers = [{ sph: 0, available: true }, { sph: -0.5, available: false }, { sph: -6.5, available: true }];
    expect(productSchema.parse({ ...validProduct, powers }).powers).toEqual(powers);
    expect(productSchema.parse(validProduct).powers).toEqual([]);
    expect(productSchema.safeParse({ ...validProduct, powers: [{ sph: 1, available: true }] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, powers: [{ sph: -6.25, available: true }] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, powers: [{ sph: -1 }] }).success).toBe(false);
  });

  it('rejects a power listed twice, and powers on a product that takes no Rx (spec #384)', () => {
    const twice = [{ sph: -1, available: true }, { sph: -1, available: false }];
    expect(productSchema.safeParse({ ...validProduct, powers: twice }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, requiresRx: false, powers: [{ sph: 0, available: true }] }).success).toBe(false);
    expect(productSchema.safeParse({ ...validProduct, requiresRx: false, powers: [] }).success).toBe(true);
  });

  it('accepts a valid product', () => {
    expect(productSchema.parse(validProduct).slug).toBe('aqua');
  });

  it('rejects an unknown product line', () => {
    const bad = { ...validProduct, productLine: 'banana' };
    expect(() => productSchema.parse(bad)).toThrow();
  });

  it('rejects a rating outside 0-5', () => {
    expect(() => productSchema.parse({ ...validProduct, rating: 9 })).toThrow();
  });

  it('rejects a product with no variants', () => {
    expect(() => productSchema.parse({ ...validProduct, variants: [] })).toThrow();
  });

  it('rejects a non-integer price, since VND has no minor unit', () => {
    const bad = { ...validProduct, variants: [{ ...validProduct.variants[0], price: 1.5 }] };
    expect(() => productSchema.parse(bad)).toThrow();
  });

  it('accepts the real duration tiers and rejects the retired biweekly tier', () => {
    for (const replacement of ['daily', 'monthly', 'threeMonth', 'sixMonth'] as const) {
      expect(productSchema.parse({ ...validProduct, replacement }).replacement).toBe(replacement);
    }
    expect(() => productSchema.parse({ ...validProduct, replacement: 'biweekly' })).toThrow();
  });

  it('specs no longer carry a uvProtection field, even if one is passed in', () => {
    const withStaleField = { ...validProduct, specs: { ...validProduct.specs, uvProtection: true } };
    const parsed = productSchema.parse(withStaleField);
    expect(parsed.specs).not.toHaveProperty('uvProtection');
  });

  it('accepts a trongSuot product with no graphicDiameter', () => {
    expect(productSchema.parse(validProduct).specs.graphicDiameter).toBeUndefined();
  });

  // The converse of the colored-lines invariant below: a clear lens has no
  // colored zone, so a stray value would band it as enlarging and render a
  // graphic-diameter spec row for a lens that has none.
  it('rejects a trongSuot product that carries a graphicDiameter', () => {
    const bad = { ...validProduct, specs: { ...validProduct.specs, graphicDiameter: '13.3mm' } };
    expect(() => productSchema.parse(bad)).toThrow();
  });

  // Both colored lines have a graphic zone — vanNhu is a glitter-textured
  // colored lens, not a third colorless one — so the invariant covers both.
  it.each(['coMau', 'vanNhu'] as const)('rejects a %s product with no graphicDiameter', (productLine) => {
    const bad = { ...validProduct, productLine };
    expect(() => productSchema.parse(bad)).toThrow();
  });

  it.each(['coMau', 'vanNhu'] as const)('accepts a %s product that has a graphicDiameter', (productLine) => {
    const good = {
      ...validProduct, productLine,
      specs: { ...validProduct.specs, graphicDiameter: '13.3mm' },
    };
    expect(productSchema.parse(good).productLine).toBe(productLine);
  });

  it.each(['toric', 'multifocal'])('rejects %s as a productLine — it is not a real Vivimoon line', (gone) => {
    expect(() => productSchema.parse({ ...validProduct, productLine: gone })).toThrow();
  });

  it('variants no longer carry a packSize field, even if one is passed in', () => {
    const withStaleField = {
      ...validProduct,
      variants: [{ ...validProduct.variants[0], packSize: '30 lenses' }],
    };
    const parsed = productSchema.parse(withStaleField);
    expect(parsed.variants[0]).not.toHaveProperty('packSize');
  });

  it('rejects two variants that repeat the same color, since color is now the only selector', () => {
    const bad = {
      ...validProduct,
      variants: [
        { ...validProduct.variants[0], id: 'v1', color: 'brown' },
        { ...validProduct.variants[0], id: 'v2', color: 'brown' },
      ],
    };
    expect(() => productSchema.parse(bad)).toThrow();
  });

  it('accepts multiple variants with distinct colors', () => {
    const good = {
      ...validProduct,
      variants: [
        { ...validProduct.variants[0], id: 'v1', color: 'brown', colorLabel: 'Brown' },
        { ...validProduct.variants[0], id: 'v2', color: 'gray', colorLabel: 'Gray' },
      ],
    };
    expect(productSchema.parse(good).variants).toHaveLength(2);
  });

  it('rejects a colorless variant sharing a product with any other variant, since nothing can select between them', () => {
    const bad = {
      ...validProduct,
      variants: [
        { ...validProduct.variants[0], id: 'v1' },
        { ...validProduct.variants[0], id: 'v2' },
      ],
    };
    expect(() => productSchema.parse(bad)).toThrow();
  });

  it('accepts a single colorless variant', () => {
    expect(productSchema.parse(validProduct).variants).toHaveLength(1);
  });
});

describe('variantSchema', () => {
  it('rejects a variant with color but no colorLabel', () => {
    const bad = { id: 'v1', sku: 'S1', color: 'brown', price: 50_000, currency: 'VND', stock: 1 };
    expect(() => variantSchema.parse(bad)).toThrow();
  });

  it('rejects a variant with colorLabel but no color', () => {
    const bad = { id: 'v1', sku: 'S1', colorLabel: 'Hazel Brown', price: 50_000, currency: 'VND', stock: 1 };
    expect(() => variantSchema.parse(bad)).toThrow();
  });

  it('accepts a variant with both color and colorLabel, or neither', () => {
    const withColor = { id: 'v1', sku: 'S1', color: 'brown', colorLabel: 'Hazel Brown', price: 50_000, currency: 'VND', stock: 1 };
    const withoutColor = { id: 'v2', sku: 'S2', price: 50_000, currency: 'VND', stock: 1 };
    expect(variantSchema.parse(withColor).color).toBe('brown');
    expect(variantSchema.parse(withoutColor).color).toBeUndefined();
  });
});

describe('reviewSchema', () => {
  it('defaults source to vivimoon when absent', () => {
    const r = reviewSchema.parse({
      id: 'r1', productId: 'p1', author: 'A', rating: 5,
      title: 't', body: 'b', createdAt: '2026-01-01',
    });
    expect(r.source).toBe('vivimoon');
    expect(r.tags).toEqual([]);
    expect(r.media).toEqual([]);
  });

  it('is pending until moderated, so an unlabelled review never goes public', () => {
    const r = reviewSchema.parse({ id: 'r1', productId: 'p1', author: 'A', rating: 5, body: 'b', createdAt: '2026-01-01' });
    expect(r.status).toBe('pending');
    expect(r.title).toBeUndefined();
  });

  it('carries a rejection reason', () => {
    const r = reviewSchema.parse({
      id: 'r1', productId: 'p1', author: 'A', rating: 5, body: 'b', createdAt: '2026-01-01',
      status: 'rejected', reason: 'Off-topic',
    });
    expect(r.reason).toBe('Off-topic');
    expect(() => reviewSchema.parse({ ...r, status: 'hidden' })).toThrow();
  });

  it('accepts a mirrored marketplace review', () => {
    const r = reviewSchema.parse({
      id: 'r2', productId: 'p1', author: 'B', rating: 4,
      title: 't', body: 'b', createdAt: '2026-01-01',
      source: 'shopee', sourceUrl: 'https://shopee.vn/x',
    });
    expect(r.source).toBe('shopee');
  });
});

describe('productQuerySchema', () => {
  it('parses URL search params, ignoring blanks', () => {
    const q = productQuerySchema.parse({ color: 'brown,clear', replacement: '', sort: 'price-asc', page: '2' });
    expect(q).toEqual({ color: 'brown,clear', sort: 'price-asc', page: 2 });
  });

  it('takes one param per filter group, holding any option ids the API lists', () => {
    const input = Object.fromEntries(FILTER_GROUP_IDS.map((id) => [id, id === 'material' ? 'moisture' : 'a,b']));
    expect(productQuerySchema.parse(input)).toEqual(input);
  });

  it('holds one Dòng lens id', () => {
    expect(productQuerySchema.safeParse({ material: 'moisture,breathable' }).success).toBe(false);
  });

  it('takes each of the six sorts and rejects any other, the old "match" included', () => {
    for (const sort of LISTING_SORTS) expect(productQuerySchema.parse({ sort }), sort).toEqual({ sort });
    expect(LISTING_SORTS[0]).toBe('default');
    for (const sort of ['match', 'cheapest']) expect(productQuerySchema.safeParse({ sort }).success, sort).toBe(false);
  });

  it.each(['0', '-1', '1.5', 'abc', '02'])('rejects page=%s', (page) => {
    expect(productQuerySchema.safeParse({ page }).success).toBe(false);
  });

  it('knows nothing of the old show, minPrice, maxPrice, productLine, brandId and quiz params', () => {
    expect(productQuerySchema.parse({ show: '16', minPrice: '1', maxPrice: '2', productLine: 'coMau', brandId: 'x', quiz: 'a' }))
      .toEqual({});
  });
});

describe('filterGroupSchema', () => {
  const label = { vi: 'x', en: 'x' };
  it('wants a description on each Dòng lens option and a picture on each Màu sắc option, and on no other', () => {
    expect(filterGroupSchema.safeParse({ id: 'material', options: [{ id: 'a', label, description: label }] }).success).toBe(true);
    expect(filterGroupSchema.safeParse({ id: 'material', options: [{ id: 'a', label }] }).success).toBe(false);
    expect(filterGroupSchema.safeParse({ id: 'color', options: [{ id: 'a', label, image: '/a.jpg' }] }).success).toBe(true);
    expect(filterGroupSchema.safeParse({ id: 'color', options: [{ id: 'a', label }] }).success).toBe(false);
    expect(filterGroupSchema.safeParse({ id: 'price', options: [{ id: 'a', label, image: '/a.jpg' }] }).success).toBe(false);
  });

  it('rejects an option id with a comma, which the address could not hold', () => {
    expect(filterGroupSchema.safeParse({ id: 'price', options: [{ id: 'a,b', label }] }).success).toBe(false);
  });
});

describe('parseProductQueryLoose', () => {
  it('keeps a valid field and drops an invalid one from a mixed query', () => {
    expect(parseProductQueryLoose({ color: 'brown', sort: 'banana', page: 'abc' })).toEqual({ color: 'brown' });
  });

  it('behaves the same as productQuerySchema.parse for an all-valid query', () => {
    const input = { color: 'brown', sort: 'price-asc', page: '3' };
    expect(parseProductQueryLoose(input)).toEqual(productQuerySchema.parse(input));
  });

  it('still drops blank-string params', () => {
    expect(parseProductQueryLoose({ color: 'brown', price: '' })).toEqual({ color: 'brown' });
  });
});

describe('productQuerySchema — q (#259)', () => {
  it('accepts and trims typed words', () => {
    expect(productQuerySchema.parse({ q: '  nâu tự nhiên ' })).toEqual({ q: 'nâu tự nhiên' });
  });
  it('reads a blank q as absent and rejects an over-long one', () => {
    expect(productQuerySchema.parse({ q: '' })).toEqual({});
    expect(productQuerySchema.safeParse({ q: 'x'.repeat(81) }).success).toBe(false);
    expect(parseProductQueryLoose({ q: '   ', replacement: 'daily' })).toEqual({ replacement: 'daily' });
  });
});

describe('productDetailsSchema (spec #384)', () => {
  const details = products.find((p) => p.details)!.details!;
  const withFeatures = (lines: typeof details.texts.features.lines) => ({ ...details, texts: { ...details.texts, features: { lines } } });

  it('accepts the mock description', () => {
    expect(productDetailsSchema.safeParse(details).success).toBe(true);
  });

  it('refuses a text with no lines, which would draw an empty list', () => {
    expect(productDetailsSchema.safeParse(withFeatures([])).success).toBe(false);
  });

  it('refuses repeated line ids, which would key two lines alike', () => {
    const [first] = details.texts.features.lines;
    expect(productDetailsSchema.safeParse(withFeatures([first, { ...first, text: { vi: 'Khác', en: 'Other' } }])).success).toBe(false);
  });
});
