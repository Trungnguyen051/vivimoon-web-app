import { catalog } from '@/lib/api/resources/catalog';
import { quiz } from '@/content/mock/quiz';
import type { CountedTile, Picture, ProductsHome, QuizDefinition, TvItem } from '@/lib/api/schemas/discovery';
import { makeupLooks } from '@/content/mock/makeup-looks';
import * as home from '@/content/mock/products-home';

/** Fills in the lens each item names; an item whose lens is no longer in the catalog is dropped. */
async function withProduct<T extends { productId: string }>(items: T[]) {
  const found = await catalog.getProductsByIds(items.map((item) => item.productId));
  return items.flatMap(({ productId, ...item }) => {
    const product = found.find((p) => p.id === productId);
    return product ? [{ ...item, product }] : [];
  });
}

export const mockDiscovery = {
  /**
   * The Products Home read (spec #365): the whole page in one answer. Lenses are resolved from the
   * catalog, and a colour or duration tile counts the lenses of the list its filter opens, so the
   * number on a tile is the total the shopper lands on. A lens no longer in the catalog drops its
   * featured slide or video.
   */
  async getProductsHome(): Promise<ProductsHome> {
    const counted = (tiles: Omit<CountedTile, 'count'>[]) =>
      Promise.all(tiles.map(async (tile) => ({
        ...tile,
        count: (await catalog.getListing({ [tile.filter.group]: tile.filter.option }))?.total ?? 0,
      })));
    return {
      heroSlides: home.heroSlides,
      vibes: home.vibes,
      occasions: home.occasions,
      makeupLooks: home.makeupLooks,
      featuredLenses: await withProduct(home.featuredLenses),
      colorTiles: await counted(home.colorTiles),
      durationTiles: await counted(home.durationTiles),
      tvItems: await withProduct(home.tvItems),
      returnsBanner: home.returnsBanner,
    };
  },

  /** Every Makeup Look of the Knowledge list, in the order they are authored: the same card as a VIVIMOON TV clip (designer answer 35). */
  async listMakeupLooks(): Promise<TvItem[]> {
    return withProduct(makeupLooks);
  },

  /** The returns banner alone, the picture Products Home shows, for the product page (spec #384); absent shows none. */
  async getReturnsBanner(): Promise<Picture | undefined> {
    return home.returnsBanner;
  },

  /** The quiz read (spec #365): three questions, each option the filters it applies. */
  async getQuizDefinition(): Promise<QuizDefinition> {
    return quiz;
  },
};

export type Discovery = typeof mockDiscovery;
