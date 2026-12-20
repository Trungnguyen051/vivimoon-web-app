import { describe, it, expect } from 'vitest';
import { mockCatalog, minPrice, inStockForBothEyes } from './mock';
import {
  FILTER_GROUP_IDS, LISTING_PAGE_SIZE, LISTING_SORTS, listingSchema, occasionSchema, productMenuSchema, type ListingSort, type Product,
} from '@/lib/api/schemas/catalog';
import { accessories, collections } from '@/content/mock';
import { filterGroups } from '@/content/mock/filter-groups';
import { matchesSearch } from './search';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { sphSteps } from '@/lib/products/rx-ranges';
import { DELETED_COLLECTION_SLUGS } from '@/tests/deleted-collections';
import { cheapestVariant } from '@/lib/products/cheapest-variant';
import { ACCESSORY_CATEGORIES } from '@/lib/products/accessory-categories';
import { existsSync } from 'node:fs';
import { join } from 'node:path';

describe('mockCatalog: the Gift Box (spec #384)', () => {
  it('gives the 6-month lenses the drawn Gift Box, with its picture and four items, and no other lens one', async () => {
    const lenses = await mockCatalog.listProducts();
    expect(lenses.some((p) => p.replacement === 'sixMonth')).toBe(true);
    for (const p of lenses) {
      if (p.replacement !== 'sixMonth') { expect(p.giftBox, p.name).toBeUndefined(); continue; }
      expect(p.giftBox?.title.vi, p.name).toBe('Mua lens 6 tháng, tặng Kits yêu mắt');
      expect(p.giftBox?.items.map((item) => item.text.vi)).toEqual([
        'Khay & bộ dụng cụ đeo lens', 'Sticker ghi hạn sử dụng', 'Hướng dẫn sử dụng', 'Khăn ướt làm sạch da',
      ]);
      expect(existsSync(join('public', p.giftBox!.image)), p.giftBox!.image).toBe(true);
    }
  });
});

describe('mockCatalog: the description (spec #384)', () => {
  it('gives the 6-month lenses the drawn description in both languages, named for each lens, with a picture', async () => {
    const lenses = await mockCatalog.listProducts();
    for (const p of lenses) {
      if (p.replacement !== 'sixMonth') { expect(p.details, p.name).toBeUndefined(); continue; }
      const { table, texts, image } = p.details!;
      expect(table.name.vi, p.name).toContain(p.name);
      expect(table.powerRange.vi).toBe('0 - 8 độ (có bán cận lệch)');
      expect(table.origin.vi).toBe('Hàn Quốc');
      expect([texts.features.lines.length, texts.choosingPower.lines.length, texts.useAndCare.lines.length]).toEqual([4, 3, 11]);
      expect(texts.choosingPower.intro?.vi).toMatch(/^CHAT VỚI VIVIMOON/);
      for (const text of [table.material, ...texts.useAndCare.lines.map((l) => l.text)]) expect(text.en.length).toBeGreaterThan(0);
      expect(existsSync(join('public', image!)), image).toBe(true);
    }
  });
});

describe('mockCatalog: the tones, buyers\' photos and clips (spec #384, #391)', () => {
  it('gives the 6-month lenses the drawn tones and buyers\' photos, each with an id and a picture file', async () => {
    const lenses = await mockCatalog.listProducts();
    for (const p of lenses.filter((lens) => lens.replacement === 'sixMonth')) {
      expect(p.makeupTones?.[0].title.vi, p.name).toBe('Tự nhiên trong trẻo');
      expect(p.buyerPhotos, p.name).toHaveLength(4);
      for (const tone of p.makeupTones!) expect(tone.text.en.length, tone.id).toBeGreaterThan(0);
      for (const { image } of [...p.makeupTones!, ...p.buyerPhotos!]) expect(existsSync(join('public', image)), image).toBe(true);
    }
  });

  it('gives every clip a video file its card can play', async () => {
    const clips = (await mockCatalog.listProducts()).flatMap((p) => p.videos ?? []);
    expect(clips.length).toBeGreaterThan(0);
    for (const clip of clips) expect(existsSync(join('public', clip.video!)), clip.id).toBe(true);
  });
});

describe('mockCatalog: the power chips (spec #384)', () => {
  /** 0, 0.5, 1, then 0.25 steps to 5, then 0.5 steps to 8, as the frames draw them. */
  const DRAWN = [0, 0.5, ...Array.from({ length: 17 }, (_, i) => 1 + i * 0.25), ...Array.from({ length: 6 }, (_, i) => 5.5 + i * 0.5)];

  it('gives each lens the drawn powers its range reaches, in order, stored below zero, with a few not available', async () => {
    const lens = await mockCatalog.getProductBySlug('aqua-daily-clear');
    const min = lens!.sphRange!.min;
    expect(lens!.powers.map((p) => p.sph)).toEqual(DRAWN.filter((m) => -m >= min).map((m) => -m || 0));
    const unavailable = lens!.powers.filter((p) => !p.available);
    expect(unavailable.length).toBeGreaterThan(0);
    expect(unavailable.length).toBeLessThan(lens!.powers.length / 2);
  });

  it('stops at the range a lens reaches', async () => {
    const short = (await mockCatalog.listProducts()).find((p) => p.sphRange?.min === -5)!;
    expect(Math.min(...short.powers.map((p) => p.sph))).toBe(-5);
  });
});

describe('mockCatalog', () => {
  it('finds a product by slug', async () => {
    const p = await mockCatalog.getProductBySlug('aqua-daily-clear');
    expect(p?.name).toBe('Aqua Daily Clear');
  });

  it('never lists an accessory, with or without filters (Product Kind)', async () => {
    const accessoryIds = new Set(accessories.map((a) => a.id));
    const lists = await Promise.all([
      mockCatalog.listProducts(),
      mockCatalog.listProducts({ sort: 'price-asc' }),
      mockCatalog.listProducts({ replacement: 'daily' }),
    ]);
    for (const list of lists) {
      expect(list.length).toBeGreaterThan(0);
      expect(list.filter((p) => accessoryIds.has(p.id))).toEqual([]);
    }
  });

  it('has no detail page for an accessory, but prices it by variant id', async () => {
    expect(await mockCatalog.getProductBySlug('nuoc-ngam-lens')).toBeNull();
    const found = await mockCatalog.getVariantById('a-nuoc-ngam-120');
    expect(found?.product.kind).toBe('accessory');
    expect(found?.variant.label).toBe('120ml');
  });

  it('returns null for an unknown slug', async () => {
    expect(await mockCatalog.getProductBySlug('nope')).toBeNull();
  });

  /** The card shows the API's badge and discount and works out neither (spec #365); the mock draws both kinds of card. */
  it("hands each lens its card badge and discount, or none", async () => {
    const list = await mockCatalog.listProducts();
    const sandkiss = list.find((p) => p.slug === 'sandkiss');
    expect(sandkiss).toMatchObject({ cardBadge: 'bestseller', discountPercent: 28 });
    expect(list.some((p) => p.cardBadge === 'new')).toBe(true);
    const plain = list.find((p) => p.slug === 'ocean-3month-clear');
    expect(plain?.cardBadge).toBeUndefined();
    expect(plain?.discountPercent).toBeUndefined();
  });

  /** The card prices nothing (spec #365): the lens carries its card's price, the variant its discount describes. */
  it('hands each lens the price its card shows, its cheapest variant', async () => {
    for (const p of await mockCatalog.listProducts()) {
      const cheapest = Math.min(...p.variants.map((v) => v.price));
      expect(p.cardPrice, p.name).toEqual({ price: cheapest, currency: p.variants[0].currency });
    }
  });

  it('matches any colour family of a set, and nothing for an unknown id', async () => {
    const [brown, vivid, both] = await Promise.all([
      mockCatalog.listProducts({ color: 'brown' }),
      mockCatalog.listProducts({ color: 'vivid' }),
      mockCatalog.listProducts({ color: 'brown,vivid' }),
    ]);
    expect(brown.length).toBeGreaterThan(0);
    expect(vivid.length).toBeGreaterThan(0);
    expect(both.map((p) => p.id).sort()).toEqual([...new Set([...brown, ...vivid].map((p) => p.id))].sort());
    expect(await mockCatalog.listProducts({ color: 'chartreuse' })).toHaveLength(0);
  });

  it('sorts by price ascending', async () => {
    const list = await mockCatalog.listProducts({ sort: 'price-asc' });
    const prices = list.map((p) => Math.min(...p.variants.map((v) => v.price)));
    expect(prices).toEqual([...prices].sort((a, b) => a - b));
  });

  it('sorts by price descending', async () => {
    const list = await mockCatalog.listProducts({ sort: 'price-desc' });
    const prices = list.map((p) => Math.min(...p.variants.map((v) => v.price)));
    expect(prices).toEqual([...prices].sort((a, b) => b - a));
  });

  it('does not mutate the fixture array when sorting', async () => {
    const before = (await mockCatalog.listProducts()).map((p) => p.id);
    await mockCatalog.listProducts({ sort: 'price-desc' });
    const after = (await mockCatalog.listProducts()).map((p) => p.id);
    expect(after).toEqual(before);
  });

  it('resolves products by id, dropping unknown ids', async () => {
    const all = await mockCatalog.listProducts();
    const list = await mockCatalog.getProductsByIds([all[0].id, 'ghost']);
    expect(list.map((p) => p.id)).toEqual([all[0].id]);
  });

  it('excludes the source product from related products', async () => {
    const p = (await mockCatalog.listProducts())[0];
    const related = await mockCatalog.getRelatedProducts(p);
    expect(related.some((r) => r.id === p.id)).toBe(false);
  });

  it('honours the related-products limit', async () => {
    const p = (await mockCatalog.listProducts())[0];
    const unlimited = await mockCatalog.getRelatedProducts(p);
    if (unlimited.length <= 2) throw new Error('fixtures have no product with more than 2 related products');
    const limited = await mockCatalog.getRelatedProducts(p, 2);
    expect(limited.length).toBe(2);
  });

  it('lists collections', async () => {
    expect((await mockCatalog.listCollections()).length).toBeGreaterThan(0);
  });

  describe('the Listing read (spec #365)', () => {
    const ids = async (query: Parameters<typeof mockCatalog.listProducts>[0]) =>
      (await mockCatalog.listProducts(query)).map((p) => p.id);
    const listing = async (...args: Parameters<typeof mockCatalog.getListing>) => (await mockCatalog.getListing(...args))!;

    it('carries more than one page of lenses, so paging is real', async () => {
      expect((await mockCatalog.listProducts()).length).toBeGreaterThan(LISTING_PAGE_SIZE * 2);
    });

    it('answers in the shape the schema states, for every Collection', async () => {
      for (const { slug } of collections) {
        expect(listingSchema.safeParse(await mockCatalog.getListing({}, slug)).success, slug).toBe(true);
      }
    });

    it('defaults to every lens, and is null for a Collection that does not exist', async () => {
      const { collection, total } = await listing();
      expect(collection.slug).toBe('all-lenses');
      expect(total).toBe((await mockCatalog.listProducts()).length);
      expect(await mockCatalog.getListing({}, 'ghost')).toBeNull();
    });

    it('scopes to the Collection it is given', async () => {
      const sale = collections.find((c) => c.slug === 'sale')!;
      const { products, total } = await listing({}, 'sale');
      expect(total).toBe(sale.productIds.length);
      expect(products.every((p) => sale.productIds.includes(p.id))).toBe(true);
    });

    it('serves pages of LISTING_PAGE_SIZE with the total of the whole result', async () => {
      const all = await ids({ sort: 'bestselling' });
      const pages = Math.ceil(all.length / LISTING_PAGE_SIZE);
      for (let page = 1; page <= pages; page++) {
        const answer = await listing({ page });
        expect(answer.page).toBe(page);
        expect(answer.total).toBe(all.length);
        expect(answer.products.map((p) => p.id)).toEqual(all.slice((page - 1) * LISTING_PAGE_SIZE, page * LISTING_PAGE_SIZE));
      }
    });

    it('answers a page past the end with the last page', async () => {
      const all = await ids({ sort: 'bestselling' });
      const last = Math.ceil(all.length / LISTING_PAGE_SIZE);
      const answer = await listing({ page: last + 5 });
      expect(answer.page).toBe(last);
      expect(answer.products.map((p) => p.id)).toEqual(all.slice((last - 1) * LISTING_PAGE_SIZE));
    });

    it('answers page 1 when nothing matches', async () => {
      expect(await listing({ color: 'chartreuse', page: 3 })).toMatchObject({ products: [], total: 0, page: 1 });
    });

    it('answers only the lenses whose ids it is given, and none it does not hold (spec #384, the read by ids)', async () => {
      const [a, b] = (await mockCatalog.listProducts()).slice(-2).map((p) => p.id);
      const { products, total } = await listing({ ids: `${a},ghost,${b}` });
      expect(products.map((p) => p.id).sort()).toEqual([a, b].sort());
      expect(total).toBe(2);
      expect((await listing({ ids: 'ghost' })).products).toEqual([]);
    });

    it('carries no facet counts', async () => {
      expect(Object.keys(await listing()).sort()).toEqual(['collection', 'groups', 'page', 'powers', 'products', 'total']);
    });

    describe('sorts', () => {
      const orderedBy: Record<ListingSort, (a: Product, b: Product) => number> = {
        default: (a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0),
        bestselling: (a, b) => (b.soldCount ?? 0) - (a.soldCount ?? 0),
        newest: (a, b) => Number(b.badges.includes('new')) - Number(a.badges.includes('new')),
        'price-asc': (a, b) => minPrice(a) - minPrice(b),
        'price-desc': (a, b) => minPrice(b) - minPrice(a),
        discount: (a, b) => discount(b) - discount(a),
      };
      const discount = (p: Product) => {
        const v = cheapestVariant(p);
        return v.compareAtPrice ? (v.compareAtPrice - v.price) / v.compareAtPrice : 0;
      };

      it.each(LISTING_SORTS)('orders the whole result by %s, across pages', async (sort) => {
        const all = (await mockCatalog.listProducts({ sort }));
        for (let i = 1; i < all.length; i++) expect(orderedBy[sort](all[i - 1], all[i]), sort).toBeLessThanOrEqual(0);
        expect((await listing({ sort })).products.map((p) => p.id)).toEqual(all.slice(0, LISTING_PAGE_SIZE).map((p) => p.id));
      });

      it('orders by best-selling when no sort is given', async () => {
        expect((await listing()).products.map((p) => p.id)).toEqual((await ids({ sort: 'bestselling' })).slice(0, LISTING_PAGE_SIZE));
      });

      it('puts a discounted lens first under the biggest discount', async () => {
        const [first] = (await listing({ sort: 'discount' })).products;
        expect(discount(first)).toBeGreaterThan(0);
      });
    });

    describe('filter groups', () => {
      it('returns the eight groups in order, with their options in order and labelled in both languages', async () => {
        const { groups } = await listing();
        expect(groups.map((g) => g.id)).toEqual([...FILTER_GROUP_IDS]);
        for (const group of groups) {
          expect(group.options.length, group.id).toBeGreaterThan(0);
          for (const option of group.options) {
            expect(option.label.vi, option.id).not.toBe('');
            expect(option.label.en, option.id).not.toBe('');
            expect(option.description !== undefined, option.id).toBe(group.id === 'material');
            expect(option.image !== undefined, option.id).toBe(group.id === 'color');
          }
        }
      });

      it('returns the drawn values', async () => {
        const { groups } = await listing();
        const vi = (id: string) => groups.find((g) => g.id === id)!.options.map((o) => o.label.vi);
        expect(vi('material')).toEqual(['Lens khoá ẩm', 'Lens cho mắt thở']);
        expect(vi('color')).toEqual(['Nâu', 'Đen', 'Xám', 'Sặc sỡ', 'Trong suốt']);
        expect(vi('replacement')).toEqual(['1 ngày', '1 tháng', '3 tháng', '6 tháng']);
        expect(vi('diameter')).toEqual(['13.0 - 13.5', '13.5 - 14.0', '14.0 - 14.5']);
        expect(vi('occasion')).toEqual(['Hằng ngày', 'Kỷ yếu', 'Dự tiệc', 'Cô dâu']);
        expect(vi('price')).toEqual(['0-100.000₫', '100.000₫ - 300.000₫', '300.000₫ - 500.000₫', '>500.000₫']);
        expect(vi('series')).toHaveLength(3);
        expect(vi('makeupStyle')).toHaveLength(4);
      });

      // A fact stated once: Search's lens words still read the dictionary's makeup styles and Occasions, until the Search spec.
      it.each(['vi', 'en'] as const)('words makeup styles and Occasions as the %s dictionary does', async (locale) => {
        const { groups } = await listing();
        const t = getDictionary(locale).filters.sidebar;
        for (const [id, table] of [['makeupStyle', t.makeupStyles], ['occasion', t.occasions]] as const) {
          for (const o of groups.find((g) => g.id === id)!.options) {
            expect(o.label[locale], o.id).toBe((table as Record<string, string>)[o.id]);
          }
        }
      });

      it('re-tags the lenses to the drawn Occasions, each of which holds some', async () => {
        for (const occasion of occasionSchema.options) {
          expect((await ids({ occasion })).length, occasion).toBeGreaterThan(0);
        }
      });

      // Walks the mock's one list of groups: each option narrows the list to the lenses it matches.
      it.each(filterGroups.flatMap((g) => g.options.map((o) => [g.id, o.id, o.matches] as const)))(
        'narrows %s to %s through the read', async (key, id, matches) => {
          const all = await mockCatalog.listProducts();
          const { total } = await listing({ [key]: id });
          expect(total).toBe(all.filter(matches).length);
          expect(await ids({ [key]: id })).toEqual(all.filter(matches).map((p) => p.id));
        });

      it('matches every option that holds a lens but the one past the drawn prices, which the mock catalog has none in', async () => {
        const empty: string[] = [];
        for (const group of filterGroups) {
          for (const option of group.options) if ((await ids({ [group.id]: option.id })).length === 0) empty.push(option.id);
        }
        expect(empty).toEqual(['over-500k']);
      });

      it('matches any option within a group, and every group across them', async () => {
        const union = new Set([...await ids({ makeupStyle: 'pink' }), ...await ids({ makeupStyle: 'orange' })]);
        expect((await ids({ makeupStyle: 'pink,orange' })).sort()).toEqual([...union].sort());
        const both = await ids({ makeupStyle: 'pink', replacement: 'monthly' });
        expect(both.length).toBeGreaterThan(0);
        expect(both.sort()).toEqual((await ids({ makeupStyle: 'pink' })).filter((id) => both.includes(id)).sort());
        expect(both.length).toBeLessThan((await ids({ makeupStyle: 'pink' })).length);
      });

      it('treats Trong suốt as the clear Product Line', async () => {
        const clear = await mockCatalog.listProducts({ color: 'clear' });
        expect(clear.length).toBeGreaterThan(0);
        expect(clear.every((p) => p.productLine === 'trongSuot')).toBe(true);
      });
    });

    it('offers the myopia powers, nearest first, and not 0', async () => {
      expect((await listing()).powers).toEqual(sphSteps().filter((sph) => sph < 0).reverse());
    });
  });

  describe('Default Rx filter (#196)', () => {
    const covers = (p: Product, sph: number) => Boolean(p.sphRange && p.sphRange.min <= sph && sph <= p.sphRange.max);

    it('every lens fixture states the sph range it is stocked in', async () => {
      expect((await mockCatalog.listProducts()).every((p) => p.sphRange)).toBe(true);
    });

    it('keeps only lenses whose range covers both eyes', async () => {
      const all = await mockCatalog.listProducts();
      const { total } = (await mockCatalog.getListing({ rx: '-2.5,-7' }))!;
      expect(total).toBeGreaterThan(0);
      expect(total).toBeLessThan(all.length);
      expect(all.filter((p) => covers(p, -2.5) && covers(p, -7))).toHaveLength(total);
    });

    it('drops a lens when only one eye is out of its range', async () => {
      const shallow = (await mockCatalog.listProducts()).find((p) => p.sphRange!.min > -10)!;
      const outside = shallow.sphRange!.min - 0.5;
      expect((await mockCatalog.listProducts({ rx: `-1,-1` })).map((p) => p.id)).toContain(shallow.id);
      expect((await mockCatalog.listProducts({ rx: `-1,${outside}` })).map((p) => p.id)).not.toContain(shallow.id);
      expect((await mockCatalog.listProducts({ rx: `${outside},-1` })).map((p) => p.id)).not.toContain(shallow.id);
    });

    it('treats 0 for an eye as any power for that eye', async () => {
      const all = await mockCatalog.listProducts();
      expect((await mockCatalog.listProducts({ rx: '0,-7' })).map((p) => p.id)).toEqual(all.filter((p) => covers(p, -7)).map((p) => p.id));
      expect((await mockCatalog.listProducts({ rx: '-7,0' })).map((p) => p.id)).toEqual(all.filter((p) => covers(p, -7)).map((p) => p.id));
      expect(await mockCatalog.listProducts({ rx: '0,0' })).toHaveLength(all.length);
    });

    it('never lists a sold-out lens: "có sẵn" is a stock claim (#246)', async () => {
      const lens = (await mockCatalog.listProducts())[0];
      const soldOut = { ...lens, variants: lens.variants.map((v) => ({ ...v, stock: 0 })) };
      expect(inStockForBothEyes(lens, '-1,-1')).toBe(true);
      expect(inStockForBothEyes(soldOut, '-1,-1')).toBe(false);
      expect(inStockForBothEyes(soldOut, '0,0')).toBe(false);
    });

    it('lists nothing for a pair of powers no lens is stocked in', async () => {
      expect((await mockCatalog.getListing({ rx: '-2.5,-30' }))!.total).toBe(0);
    });
  });

  describe('the product-menu read (spec #365)', () => {
    it('answers in the read\'s own shape: four groups in the drawn order', async () => {
      const menu = productMenuSchema.parse(await mockCatalog.getProductMenu());
      expect(menu.groups.map((group) => group.id)).toEqual(['color', 'expiry', 'diameter', 'accessories']);
    });

    /** Walked from both reads: each lens group is the Listing's filter group, every option in its order, nothing added. */
    it.each([['color', 'color'], ['expiry', 'replacement'], ['diameter', 'diameter']] as const)(
      'builds %s from the Listing read\'s %s group',
      async (menuGroup, filterGroup) => {
        const { groups } = (await mockCatalog.getListing())!;
        const listed = groups.find((group) => group.id === filterGroup)!.options.map((option) => option.id);
        const group = (await mockCatalog.getProductMenu()).groups.find((g) => g.id === menuGroup)!;

        expect(group.values.map((value) => 'filter' in value && value.filter)).toEqual(
          listed.map((option) => ({ group: filterGroup, option })),
        );
      },
    );

    it('labels every value in both languages, the colours as the menu draws them', async () => {
      const { groups } = await mockCatalog.getProductMenu();
      for (const value of groups.flatMap((group): { label: { vi: string; en: string } }[] => group.values)) {
        expect(value.label.vi && value.label.en).toBeTruthy();
      }
      expect(groups[0].values.map((value) => value.label.vi)).toEqual(['Nâu', 'Đen', 'Xám', 'Sặc sỡ', 'Không màu']);
      expect(groups[2].values.map((value) => value.label.vi)).toEqual(['13.0 - 13.5', '13.5 - 14.0', '14.0 - 14.5']);
    });

    it('gives every colour a swatch picture that exists', async () => {
      const [color] = (await mockCatalog.getProductMenu()).groups;
      for (const { swatch } of color.values) {
        expect(existsSync(join(process.cwd(), 'public', swatch)), swatch).toBe(true);
      }
    });

    it('keeps Phụ kiện\'s three categories', async () => {
      const accessoriesGroup = (await mockCatalog.getProductMenu()).groups[3];
      expect(accessoriesGroup.values.map((value) => value.category)).toEqual(ACCESSORY_CATEGORIES);
    });
  });

  describe('Collections (spec #365)', () => {
    it.each(DELETED_COLLECTION_SLUGS)('no longer holds the deleted %s', async (slug) => {
      expect(await mockCatalog.getCollection(slug)).toBeNull();
      expect(await mockCatalog.getListing({}, slug)).toBeNull();
    });

    it('gives each Collection a title in both languages and a banner picture', async () => {
      for (const { slug } of await mockCatalog.listCollections()) {
        const { collection } = (await mockCatalog.getListing({}, slug))!;
        expect(collection.title.vi && collection.title.en, slug).toBeTruthy();
        expect(collection.bannerImage, slug).toMatch(/^\/images\//);
      }
    });

    it('serves each lens with its card picture per view, one of its own pictures', async () => {
      const { products } = (await mockCatalog.getListing())!;
      expect(products.some((p) => p.cardImages)).toBe(true);
      for (const p of products) {
        for (const image of Object.values(p.cardImages ?? {})) expect(p.images, p.name).toContain(image);
      }
    });
  });

  describe('Search results (#259)', () => {
    it('keeps only the lenses that match every typed word', async () => {
      const all = await mockCatalog.listProducts();
      const { total } = (await mockCatalog.getListing({ q: 'nau tu nhien' }))!;
      expect(total).toBeGreaterThan(0);
      expect(total).toBeLessThan(all.length);
      expect(all.filter((p) => matchesSearch(p, 'nâu tự nhiên'))).toHaveLength(total);
    });

    it('combines with a filter and a Default Rx', async () => {
      const q = 'nâu';
      const base = (await mockCatalog.getListing({ q }))!.total;
      const filtered = await mockCatalog.listProducts({ q, replacement: 'monthly' });
      expect(filtered.every((p) => p.replacement === 'monthly' && matchesSearch(p, q))).toBe(true);
      expect((await mockCatalog.getListing({ q, rx: '-9,-9' }))!.total).toBeLessThanOrEqual(base);
    });

    it('never returns an accessory, and nothing for words no lens states', async () => {
      const accessoryIds = new Set(accessories.map((a) => a.id));
      expect((await mockCatalog.listProducts({ q: 'lens' })).some((p) => accessoryIds.has(p.id))).toBe(false);
      expect((await mockCatalog.getListing({ q: 'zzzz' }))!.total).toBe(0);
    });
  });

  describe('Search suggestions (#260)', () => {
    it('offers the first three results in best-selling order and the real total', async () => {
      const full = await mockCatalog.listProducts({ q: 'lens', sort: 'bestselling' });
      const { products, total } = await mockCatalog.searchSuggestions('lens');
      expect(total).toBe(full.length);
      expect(products.map((p) => p.id)).toEqual(full.slice(0, 3).map((p) => p.id));
    });

    it('suggests at most three categories, each with the size of the listing it opens', async () => {
      const { categories } = await mockCatalog.searchSuggestions('lens nâu khoá ẩm 1 tháng');
      expect(categories).toHaveLength(3);
      for (const category of categories) {
        const params = Object.fromEntries(new URLSearchParams(category.query));
        expect(category.count, category.id).toBe((await mockCatalog.getListing(params))!.total);
        expect(category.count, category.id).toBeGreaterThan(0);
      }
    });

    it('names the category the words name', async () => {
      const { categories } = await mockCatalog.searchSuggestions('nâu');
      expect(categories.map((c) => c.id)).toEqual(['color:brown']);
    });

    it('offers nothing for words no lens states', async () => {
      expect(await mockCatalog.searchSuggestions('zzzz')).toEqual({ categories: [], products: [], total: 0 });
    });
  });
});
