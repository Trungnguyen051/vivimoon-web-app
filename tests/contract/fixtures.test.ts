/**
 * Contract conformance — mock side.
 *
 * Every fixture must satisfy the same schema the real API will be held to.
 * This is what stops mock data drifting from the contract we handed Vivimoon's
 * backend developer, and it is the local half of `npm run test:contract`.
 */
import { describe, it, expect } from 'vitest';
import { z } from 'zod';
import { products, accessories, collections, reviews, users, vouchers, orders, galleries, articles } from '@/content/mock';
import { quiz } from '@/content/quiz';
import {
  FILTER_GROUP_IDS, productSchema, accessorySchema, collectionSchema, filterGroupSchema, reviewSchema, lensGallerySchema, productLineSchema,
} from '@/lib/api/schemas/catalog';
import { filterGroups } from '@/content/mock/filter-groups';
import { quizDefinitionSchema, productsHomeSchema } from '@/lib/api/schemas/discovery';
import { mockDiscovery } from '@/lib/api/resources/discovery/mock';
import { articleSchema } from '@/lib/api/schemas/editorial';
import { userSchema } from '@/lib/api/schemas/auth';
import { voucherSchema } from '@/lib/api/schemas/cart';
import { orderSchema, orderStatusSchema } from '@/lib/api/schemas/orders';

function expectAllValid<T extends z.ZodTypeAny>(schema: T, rows: unknown[], label: string) {
  const failures: string[] = [];
  rows.forEach((row, i) => {
    const result = schema.safeParse(row);
    if (!result.success) {
      failures.push(`${label}[${i}]: ${result.error.issues.map((x) => `${x.path.join('.')} ${x.message}`).join('; ')}`);
    }
  });
  expect(failures, failures.join('\n')).toEqual([]);
}

describe('fixture conformance', () => {
  it('has fixtures to check', () => {
    expect(products.length).toBeGreaterThan(0);
    expect(collections.length).toBeGreaterThan(0);
    expect(reviews.length).toBeGreaterThan(0);
    expect(vouchers.length).toBeGreaterThan(0);
    expect(orders.length).toBeGreaterThan(0);
  });

  it('every product satisfies productSchema', () => {
    expectAllValid(productSchema, products, 'product');
  });

  it('every accessory satisfies accessorySchema', () => {
    expect(accessories.length).toBeGreaterThan(0);
    expectAllValid(accessorySchema, accessories, 'accessory');
  });

  it('every article satisfies articleSchema', () => {
    expectAllValid(articleSchema, articles, 'article');
  });

  it('every collection satisfies collectionSchema', () => {
    expectAllValid(collectionSchema, collections, 'collection');
  });

  it('the mock filter groups satisfy filterGroupSchema, one per group id, in order, with unique option ids', () => {
    expectAllValid(filterGroupSchema, filterGroups.map((g) => ({ ...g, options: g.options.map(({ matches: _m, ...o }) => o) })), 'filterGroup');
    expect(filterGroups.map((g) => g.id)).toEqual([...FILTER_GROUP_IDS]);
    for (const g of filterGroups) expect(new Set(g.options.map((o) => o.id)).size, g.id).toBe(g.options.length);
  });

  it('every review satisfies reviewSchema', () => {
    expectAllValid(reviewSchema, reviews, 'review');
  });

  it('collection productIds all resolve to a real product', () => {
    const ids = new Set(products.map((p) => p.id));
    const dangling = collections.flatMap((c) =>
      c.productIds.filter((id) => !ids.has(id)).map((id) => `${c.slug} -> ${id}`),
    );
    expect(dangling).toEqual([]);
  });

  it('review productIds all resolve to a real product', () => {
    const ids = new Set(products.map((p) => p.id));
    const dangling = reviews.filter((r) => !ids.has(r.productId)).map((r) => r.id);
    expect(dangling).toEqual([]);
  });

  it('every gallery satisfies lensGallerySchema', () => {
    expectAllValid(lensGallerySchema, galleries, 'gallery');
  });

  it('gallery productIds all resolve to a real product', () => {
    const ids = new Set(products.map((p) => p.id));
    const dangling = galleries.filter((g) => !ids.has(g.productId)).map((g) => g.productId);
    expect(dangling).toEqual([]);
  });

  it('variant ids are globally unique', () => {
    // Across lenses AND accessories: pricing looks a variant up by id alone.
    const all = [...products, ...accessories].flatMap((p) => p.variants.map((v) => v.id));
    expect(all.length).toBe(new Set(all).size);
  });

  it('every Bundle names accessories that are for sale, and saves something', () => {
    const forSale = new Map(accessories.filter((a) => !a.giftOnly).map((a) => [a.id, a]));
    const withBundle = products.filter((p) => p.bundle);
    expect(withBundle.length).toBeGreaterThan(0);
    for (const p of withBundle) {
      const items = p.bundle!.accessoryIds.map((id) => forSale.get(id));
      expect(items.every(Boolean), p.id).toBe(true);
      // The Bundle adds each accessory's first variant; the lens counts as a pair.
      const apart = p.variants[0].price * 2 + items.reduce((sum, a) => sum + a!.variants[0].price, 0);
      expect(p.bundle!.price, p.id).toBeLessThan(apart);
    }
  });

  /** A slug is both the article's route key and its React key, so a duplicate hides one article. */
  it('article slugs are unique', () => {
    const slugs = articles.map((a) => a.slug);
    expect(slugs.length).toBe(new Set(slugs).size);
  });

  it('product slugs are unique', () => {
    const slugs = products.map((p) => p.slug);
    expect(slugs.length).toBe(new Set(slugs).size);
  });

  it('every user satisfies userSchema', () => {
    expectAllValid(userSchema, users, 'user');
  });

  it('user phones are unique', () => {
    const phones = users.map((u) => u.phone);
    expect(phones.length).toBe(new Set(phones).size);
  });

  it('prices every fixture in VND (#210)', () => {
    const currencies = [
      ...[...products, ...accessories].flatMap((p) => p.variants.map((v) => v.currency)),
      ...orders.flatMap((o) => [o.totals.currency, ...o.lines.map((l) => l.currency)]),
    ];
    expect(new Set(currencies)).toEqual(new Set(['VND']));
  });

  it('every voucher satisfies voucherSchema', () => {
    expectAllValid(voucherSchema, vouchers, 'voucher');
  });

  it('voucher codes are unique', () => {
    const codes = vouchers.map((v) => v.code);
    expect(codes.length).toBe(new Set(codes).size);
  });

  it('every order satisfies orderSchema', () => {
    expectAllValid(orderSchema, orders, 'order');
  });

  it('order codes are unique', () => {
    const codes = orders.map((o) => o.code);
    expect(codes.length).toBe(new Set(codes).size);
  });

  it('order ids resolve to a real user', () => {
    const ids = new Set(users.map((u) => u.id));
    const dangling = orders.filter((o) => o.userId && !ids.has(o.userId)).map((o) => o.id);
    expect(dangling).toEqual([]);
  });

  it('seed orders span every OrderStatus', () => {
    const statuses = new Set(orders.map((o) => o.status));
    for (const status of orderStatusSchema.options) {
      expect(statuses.has(status), `missing seeded order with status "${status}"`).toBe(true);
    }
  });

  it('every quiz question has a helper line and every option a sub-label, in both locales (#263)', () => {
    for (const q of quiz.questions) {
      expect(q.helper?.vi.trim(), q.id).toBeTruthy();
      expect(q.helper?.en.trim(), q.id).toBeTruthy();
      for (const o of q.options) {
        expect(o.sublabel?.vi.trim(), o.id).toBeTruthy();
        expect(o.sublabel?.en.trim(), o.id).toBeTruthy();
      }
    }
  });

  it('the mock Products Home read satisfies productsHomeSchema, tile and lens ids unique', async () => {
    const home = await mockDiscovery.getProductsHome();
    expect(productsHomeSchema.safeParse(home).success).toBe(true);
    for (const list of [home.heroSlides, home.occasions, home.makeupLooks, home.colorTiles, home.durationTiles, home.tvItems]) {
      expect(new Set(list.map((item) => item.id)).size).toBe(list.length);
    }
    expect(new Set(home.featuredLenses.map((f) => f.product.id)).size).toBe(home.featuredLenses.length);
  });

  it('content/quiz.ts satisfies quizDefinitionSchema', () => {
    const result = quizDefinitionSchema.safeParse(quiz);
    expect(result.success, result.success ? '' : result.error.issues.map((x) => `${x.path.join('.')} ${x.message}`).join('; ')).toBe(true);
  });

  it('every productLine is reachable from at least one quiz option tag', () => {
    // scoreQuiz derives `productLine:<value>` per product (lib/products/quiz-scoring.ts);
    // a line no option weights can never be recommended to anyone.
    const tagged = new Set(
      quiz.questions.flatMap((q) => q.options.flatMap((o) => Object.keys(o.tags))),
    );
    for (const line of productLineSchema.options) {
      expect(tagged.has(`productLine:${line}`), `no quiz option weights productLine:${line}`).toBe(true);
    }
  });

  it('the colored-lenses collection holds every colored product', () => {
    // Both coMau and vanNhu are colored lines — only trongSuot has no colored
    // zone — so neither may silently fall out of the collection.
    const colored = products.filter((p) => p.productLine !== 'trongSuot').map((p) => p.id);
    const collected = collections.find((c) => c.slug === 'colored-lenses')?.productIds ?? [];
    expect(colored.length).toBeGreaterThan(1);
    expect([...collected].sort()).toEqual([...colored].sort());
  });

  it('quiz question and option ids are unique', () => {
    const questionIds = quiz.questions.map((q) => q.id);
    expect(questionIds.length).toBe(new Set(questionIds).size);
    for (const q of quiz.questions) {
      const optionIds = q.options.map((o) => o.id);
      expect(optionIds.length, `${q.id} has duplicate option ids`).toBe(new Set(optionIds).size);
    }
  });
});
