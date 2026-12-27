import { existsSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { mockDiscovery } from './mock';
import { catalog } from '@/lib/api/resources/catalog';
import { productsHomeSchema, quizDefinitionSchema, tvItemSchema } from '@/lib/api/schemas/discovery';

describe('mockDiscovery.getQuizDefinition', () => {
  it('returns the three drawn questions in the read’s shape', async () => {
    const quiz = quizDefinitionSchema.parse(await mockDiscovery.getQuizDefinition());
    expect(quiz.questions.map((q) => q.prompt.vi)).toEqual([
      'Bạn tìm lens không độ hay lens cận?', 'Bạn tìm lens tông màu gì?', 'Bạn tìm lens có hạn sử dụng bao lâu?',
    ]);
    expect(quiz.questions.map((q) => q.options.map((o) => o.label.vi))).toEqual([
      ['Lens không độ', 'Lens cận'], ['Nâu, đen', 'Xám', 'Nổi bật', 'Không màu'], ['Lens ngày', 'Lens tháng'],
    ]);
  });

  it('applies no filter for the power, a Màu sắc for the tone and a Hạn sử dụng for the duration', async () => {
    const [power, tone, duration] = (await mockDiscovery.getQuizDefinition()).questions;
    expect(power.options.every((o) => o.filters.length === 0)).toBe(true);
    expect(tone.options.every((o) => o.filters.length > 0 && o.filters.every((f) => f.group === 'color'))).toBe(true);
    expect(duration.options.every((o) => o.filters.length > 0 && o.filters.every((f) => f.group === 'replacement'))).toBe(true);
  });

  it('carries only filters the Listing read offers', async () => {
    const { groups } = (await catalog.getListing())!;
    const offered = new Set(groups.flatMap((g) => g.options.map((o) => `${g.id}=${o.id}`)));
    const carried = (await mockDiscovery.getQuizDefinition()).questions
      .flatMap((q) => q.options.flatMap((o) => o.filters.map((f) => `${f.group}=${f.option}`)));
    expect(carried.length).toBeGreaterThan(0);
    for (const filter of carried) expect(offered, filter).toContain(filter);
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

describe('mockDiscovery.listMakeupLooks', () => {
  it('returns every look with the lens it wears, a sample video that is in the repo, and one without, so both states show', async () => {
    const looks = tvItemSchema.array().parse(await mockDiscovery.listMakeupLooks());
    expect(looks).toHaveLength(5);
    const videos = looks.flatMap((look) => look.video ?? []);
    expect(videos).toHaveLength(looks.length - 1);
    for (const file of [...videos, ...looks.map((look) => look.poster)]) expect(existsSync(`public${file}`), file).toBe(true);
  });
});

describe('mockDiscovery.getReturnsBanner', () => {
  it('returns the picture Products Home shows', async () => {
    expect(await mockDiscovery.getReturnsBanner()).toEqual((await mockDiscovery.getProductsHome()).returnsBanner);
    expect(await mockDiscovery.getReturnsBanner()).toBeDefined();
  });
});
