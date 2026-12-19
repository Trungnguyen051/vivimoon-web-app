import { catalog } from '@/lib/api/resources/catalog';
import { scoreQuiz } from '@/lib/products/quiz-scoring';
import { quiz } from '@/content/quiz';
import type { Product } from '@/lib/api/schemas/catalog';
import type { CountedTile, ProductsHome, QuizAnswer, QuizDefinition } from '@/lib/api/schemas/discovery';
import * as home from '@/content/mock/products-home';

/** Thrown by `submitQuiz` for an answer referencing an unknown question/option
 *  id — a client bug. Route handlers map this to `validation_failed`. */
export class DiscoveryError extends Error {
  constructor(message: string, readonly code: 'validation_failed' = 'validation_failed') {
    super(message);
    this.name = 'DiscoveryError';
  }
}

export const mockDiscovery = {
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

  async getQuizDefinition(): Promise<QuizDefinition> {
    return quiz;
  },

  /**
   * Validates every answer against the real question/option ids, and that no
   * question is answered twice, before scoring: a bad quiz answer is a client bug and should
   * error (spec Task 7 Step 4). A duplicate questionId would otherwise let
   * `accumulateWeights` (quiz-scoring.ts) count that option's tag weights
   * twice, silently skewing the ranking.
   */
  async submitQuiz(answers: QuizAnswer[]): Promise<Product[]> {
    const seenQuestionIds = new Set<string>();
    for (const answer of answers) {
      if (seenQuestionIds.has(answer.questionId)) {
        throw new DiscoveryError(`Duplicate answer for question "${answer.questionId}"`);
      }
      seenQuestionIds.add(answer.questionId);
      const question = quiz.questions.find((q) => q.id === answer.questionId);
      const option = question?.options.find((o) => o.id === answer.optionId);
      if (!option) {
        throw new DiscoveryError(`Unknown question/option "${answer.questionId}/${answer.optionId}"`);
      }
    }
    const products = await catalog.listProducts();
    return scoreQuiz(answers, quiz.questions, products);
  },
};

export type Discovery = typeof mockDiscovery;
