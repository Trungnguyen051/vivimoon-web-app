import { about, articles, makeupLooks } from '@/content/mock';
import type { About, Article, ArticleList, ArticleQuery, MakeupLook } from '@/lib/api/schemas/editorial';
import { foldedIncludes, localizedValues, searchTerm } from '@/lib/text/fold';

/**
 * Everything a shopper could plausibly be searching for, in every locale.
 *
 * Title and excerpt only: a match inside a body would be invisible on the card that
 * claims it, which reads as a wrong result rather than a found one.
 */
function searchable(article: Article): string[] {
  return localizedValues(article.title, article.excerpt);
}

/** The Article the frames draw as "NỔI BẬT" (`1088:1459`, `1141:12558`). */
export const FEATURED_SLUG = 'lens-khoa-am-hay-lens-cho-mat-tho';

const newestFirst = (a: Article, b: Article) => b.publishedAt.localeCompare(a.publishedAt);

export const mockEditorial = {
  /**
   * The Knowledge list (spec #499): the featured Article apart, one window of the others, newest first by default, and
   * how many there are in all. A Reading Theme or a search narrows it: then no Article stands apart, and the featured one
   * is a match like any other, so a shopper who searches for it finds it. An order or a window alone does not narrow.
   */
  async listArticles({ readingTheme, q, sort, start = 0, size }: ArticleQuery = {}): Promise<ArticleList> {
    const all = [...articles].sort(newestFirst);
    const term = searchTerm(q);
    const featured = readingTheme || term ? null : (all.find((a) => a.slug === FEATURED_SLUG) ?? all[0] ?? null);

    const list = all.filter((a) =>
      a !== featured && (!readingTheme || a.readingTheme === readingTheme) && (!term || foldedIncludes(searchable(a), term)));
    if (sort === 'oldest') list.sort((a, b) => newestFirst(b, a));

    return { featured, articles: list.slice(start, size === undefined ? undefined : start + size), total: list.length };
  },

  /**
   * Every Makeup Look there is, in the order they are authored.
   *
   * No query: the row shows the whole set, so there is nothing to filter and nothing to
   * page. It lives on this resource rather than beside the page because a Look is
   * editorial content with per-locale titles — the same reason Articles are here, and
   * the same seam a CMS would replace.
   */
  async listMakeupLooks(): Promise<MakeupLook[]> {
    return [...makeupLooks];
  },

  async getArticleBySlug(slug: string): Promise<Article | null> {
    return articles.find((a) => a.slug === slug) ?? null;
  },

  /** The Articles related to one: here the newest others with its Reading Theme. The backend owns the rule and the order. */
  async listRelatedArticles(slug: string): Promise<Article[]> {
    const article = articles.find((a) => a.slug === slug);
    if (!article) return [];
    return articles.filter((a) => a.readingTheme === article.readingTheme && a !== article).sort(newestFirst);
  },

  /** The whole About page in one read (spec #520). */
  async getAbout(): Promise<About> {
    return about;
  },
};

export type Editorial = typeof mockEditorial;
