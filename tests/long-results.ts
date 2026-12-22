import { articles, products } from '@/content/mock';

/**
 * Calls `run` with 72 lenses and 33 or more Articles in the mock content, so a Search for "lens" fills several
 * pages of either tab: the content itself fits one page. The copies are taken out again after.
 */
export async function withLongResults(run: () => Promise<void>): Promise<void> {
  const lenses = products.length;
  const posts = articles.length;
  for (const n of [2, 3]) {
    products.push(...products.slice(0, lenses).map((p) => ({ ...p, id: `${p.id}-${n}`, slug: `${p.slug}-${n}` })));
    articles.push(...articles.slice(0, posts).map((a) => ({ ...a, slug: `${a.slug}-${n}` })));
  }
  try {
    await run();
  } finally {
    products.length = lenses;
    articles.length = posts;
  }
}
