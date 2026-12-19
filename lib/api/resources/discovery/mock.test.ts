import { describe, it, expect } from 'vitest';
import { mockDiscovery, DiscoveryError } from './mock';
import { products } from '@/content/mock';
import { quiz } from '@/content/quiz';
import { eyeEnlargementBand } from '@/lib/products/eye-enlargement';
import { catalog } from '@/lib/api/resources/catalog';
import { productsHomeSchema } from '@/lib/api/schemas/discovery';

describe('mockDiscovery.compare', () => {
  it('returns rows in the order the ids were given, not catalog order', () => {
    const [a, b] = products;
    const result = mockDiscovery.compare([b.id, a.id]);
    return result.then((matrix) => {
      expect(matrix.products.map((p) => p.id)).toEqual([b.id, a.id]);
    });
  });

  it("bands eyeEnlargement per each product's own graphic diameter, not total diameter", async () => {
    const product = products[0];
    const matrix = await mockDiscovery.compare([product.id]);
    expect(matrix.products[0].eyeEnlargement).toBe(eyeEnlargementBand(product.specs.graphicDiameter));
  });

  it('silently drops an id that is not in the catalog', async () => {
    const product = products[0];
    const matrix = await mockDiscovery.compare([product.id, 'not-a-real-id']);
    expect(matrix.products).toHaveLength(1);
    expect(matrix.products[0].id).toBe(product.id);
  });

  it('maps expiry to the replacement schedule and price/currency to the cheapest variant', async () => {
    const product = products[0];
    const cheapest = product.variants.reduce((min, v) => (v.price < min.price ? v : min), product.variants[0]);
    const matrix = await mockDiscovery.compare([product.id]);
    expect(matrix.products[0].expiry).toBe(product.replacement);
    expect(matrix.products[0].price).toBe(cheapest.price);
    expect(matrix.products[0].currency).toBe(cheapest.currency);
  });
});

describe('mockDiscovery.getQuizDefinition', () => {
  it('returns content/quiz.ts as-is', async () => {
    const definition = await mockDiscovery.getQuizDefinition();
    expect(definition).toEqual(quiz);
  });
});

describe('mockDiscovery.submitQuiz', () => {
  it('scores real question/option answers against the real catalog', async () => {
    const q = quiz.questions[0];
    const recommendations = await mockDiscovery.submitQuiz([
      { questionId: q.id, optionId: q.options[0].id },
    ]);
    expect(recommendations.length).toBeGreaterThan(0);
  });

  it('rejects an answer referencing an unknown question id', async () => {
    await expect(
      mockDiscovery.submitQuiz([{ questionId: 'not-a-question', optionId: 'not-an-option' }]),
    ).rejects.toBeInstanceOf(DiscoveryError);
  });

  it('rejects an answer referencing an unknown option id on a real question', async () => {
    const q = quiz.questions[0];
    await expect(
      mockDiscovery.submitQuiz([{ questionId: q.id, optionId: 'not-an-option' }]),
    ).rejects.toBeInstanceOf(DiscoveryError);
  });

  it('rejects two answers for the same question rather than double-counting its weight', async () => {
    const q = quiz.questions[0];
    await expect(
      mockDiscovery.submitQuiz([
        { questionId: q.id, optionId: q.options[0].id },
        { questionId: q.id, optionId: q.options[1].id },
      ]),
    ).rejects.toBeInstanceOf(DiscoveryError);
  });
});

describe('mockDiscovery.getProductsHome', () => {
  it('returns the whole page in the shape the schema holds', async () => {
    expect(productsHomeSchema.safeParse(await mockDiscovery.getProductsHome()).success).toBe(true);
  });

  it('returns what the frames draw: four Occasions, four makeup looks, five colour tiles, four duration tiles', async () => {
    const home = await mockDiscovery.getProductsHome();
    expect(home.occasions.map((t) => t.label.vi)).toEqual(['Hằng ngày', 'Kỷ yếu', 'Dự tiệc', 'Cô dâu']);
    expect(home.makeupLooks).toHaveLength(4);
    expect(home.colorTiles.map((t) => t.label.vi)).toEqual(['Nâu', 'Đen', 'Xám', 'Sặc sỡ', 'Không màu']);
    expect(home.durationTiles).toHaveLength(4);
  });

  /** A tile's filter must be one the Listing read offers, or it opens a list whose chip never shows. */
  it('gives every tile a filter whose option the Listing read lists in that group', async () => {
    const home = await mockDiscovery.getProductsHome();
    const { groups } = (await catalog.getListing())!;
    const tiles = [...home.occasions, ...home.makeupLooks, ...home.colorTiles, ...home.durationTiles];
    for (const { id, filter } of tiles) {
      const options = groups.find((g) => g.id === filter.group)?.options.map((o) => o.id);
      expect(options, `${id}: ${filter.group}=${filter.option}`).toContain(filter.option);
    }
  });

  it('counts each colour and duration tile as the list its filter opens', async () => {
    const home = await mockDiscovery.getProductsHome();
    for (const tile of [...home.colorTiles, ...home.durationTiles]) {
      const listing = await catalog.getListing({ [tile.filter.group]: tile.filter.option });
      expect(tile.count, tile.id).toBe(listing!.total);
    }
    expect(home.colorTiles.some((t) => t.count > 0)).toBe(true);
  });

  it('labels "Không màu" the colour tile that opens the Màu sắc option "Trong suốt"', async () => {
    const home = await mockDiscovery.getProductsHome();
    const { groups } = (await catalog.getListing())!;
    const clear = home.colorTiles.find((t) => t.label.vi === 'Không màu')!;
    const option = groups.find((g) => g.id === 'color')!.options.find((o) => o.id === clear.filter.option);
    expect(option?.label.vi).toBe('Trong suốt');
  });
});
