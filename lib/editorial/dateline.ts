import type { Article } from '@/lib/api/schemas/editorial';
import type { Locale } from '@/lib/i18n/config';
import { formatPublishedDate } from '@/lib/utils/format';
import { readingMinutes } from './reading-time';
import { fill } from '@/lib/i18n/fill';

/**
 * Author · reading time · date — the one line that dates an Article.
 *
 * The Knowledge index's line, for its Lead Article and its cards; the Article's own page
 * shows the Reading Time and the date only.
 *
 * Takes the reading-time template rather than the dictionary. A `lib` module that
 * imported the dictionary would make every caller's locale the module's business, and
 * the template is the only copy this line needs.
 */
export function articleDateline(article: Article, locale: Locale, readingTimeTemplate: string): string {
  return [
    article.author,
    fill(readingTimeTemplate, { count: readingMinutes(article.body[locale]) }),
    formatPublishedDate(article.publishedAt, locale),
  ].join(' · ');
}
