import { catalog } from '@/lib/api/resources/catalog';
import { eyeEnlargementBand } from '@/lib/products/eye-enlargement';
import { cheapestVariant } from '@/lib/products/cheapest-variant';
import { quiz } from '@/content/mock/quiz';
import type { ComparisonMatrix, ComparisonRow, Product } from '@/lib/api/schemas/catalog';
import type { CountedTile, ProductsHome, QuizDefinition } from '@/lib/api/schemas/discovery';
import * as home from '@/content/mock/products-home';

function toComparisonRow(product: Product): ComparisonRow {
  const variant = cheapestVariant(product);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    image: product.images[0],
    color: variant.color,
    colorLabel: variant.colorLabel,
    diameter: product.specs.diameter,
    eyeEnlargement: eyeEnlargementBand(product.specs.graphicDiameter),
    // "Lifespan" (spec §10) is the existing replacement schedule, relabeled.
    expiry: product.replacement,
    price: variant.price,
    currency: variant.currency,
  };
}

export const mockDiscovery = {
  /**
   * `catalog.getProductsByIds` already preserves the caller's id order and
   * silently drops unknown ids — both properties this inherits for free, so
   * a stale compare-tray id (a product that left the catalog) degrades the
   * same way a stale Favorite does (spec §10, M3 precedent) rather than
   * erroring.
   */
  async compare(productIds: string[]): Promise<ComparisonMatrix> {
    const products = await catalog.getProductsByIds(productIds);
    return { products: products.map(toComparisonRow) };
  },

  /**
   * The Products Home read (spec #365): the whole page in one answer. Lenses are resolved from the
   * catalog, and a colour or duration tile counts the lenses of the list its filter opens, so the
   * number on a tile is the total the shopper lands on. A lens no longer in the catalog drops its
   * featured slide or video.
   */
  async getProductsHome(): Promise<ProductsHome> {
    const withProduct = async <T extends { productId: string }>(items: T[]) => {
      const found = await catalog.getProductsByIds(items.map((item) => item.productId));
      return items.flatMap(({ productId, ...item }) => {
        const product = found.find((p) => p.id === productId);
        return product ? [{ ...item, product }] : [];
      });
    };
    const counted = (tiles: Omit<CountedTile, 'count'>[]) =>
      Promise.all(tiles.map(async (tile) => ({
        ...tile,
        count: (await catalog.getListing({ [tile.filter.group]: tile.filter.option }))?.total ?? 0,
      })));
    return {
      heroSlides: home.heroSlides,
      occasions: home.occasions,
      makeupLooks: home.makeupLooks,
      featuredLenses: await withProduct(home.featuredLenses),
      colorTiles: await counted(home.colorTiles),
      durationTiles: await counted(home.durationTiles),
      tvItems: await withProduct(home.tvItems),
      returnsBanner: home.returnsBanner,
    };
  },

  /** The quiz read (spec #365): three questions, each option the filters it applies. */
  async getQuizDefinition(): Promise<QuizDefinition> {
    return quiz;
  },
};

export type Discovery = typeof mockDiscovery;
