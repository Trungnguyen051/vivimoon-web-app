import type { Article } from '@/lib/api/schemas/editorial';
import { readingMinutes } from '@/lib/editorial/reading-time';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatDate } from '@/lib/utils/format';

/** An Article's Reading Time and publishing date, "5 phút đọc · 20/09/2026", as every Article card, row and page writes it. */
export function minutesAndDate(
  article: Pick<Article, 'body' | 'publishedAt'>,
  locale: Locale,
  /** The dictionary's `articles.readingTime`, "{count} phút đọc". */
  readingTime: Dictionary['articles']['readingTime'],
): string {
  return `${fill(readingTime, { count: readingMinutes(article.body[locale]) })} · ${formatDate(article.publishedAt)}`;
}
