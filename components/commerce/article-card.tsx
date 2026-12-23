import Image from 'next/image';
import Link from 'next/link';
import type { Article } from '@/lib/api/schemas/editorial';
import { readingMinutes } from '@/lib/editorial/reading-time';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { matchedParts } from '@/lib/text/matched-parts';
import { formatDate } from '@/lib/utils/format';

/**
 * An Article as a card: in Search results (`1336:33405`, `1351:24038`), the typed `words` coloured in its title, and
 * without them on the Knowledge list (`1090:1435`). Picture, title, then its Reading Time and publishing
 * date. The whole card opens the Article's page. It fills its grid cell, so cards in a row are one height.
 * The Knowledge list still draws the older `ArticleCards`, until its own redesign moves onto this one.
 *
 * @summary The one Article card: picture, title, reading time and date, opening the Article.
 */
export function ArticleCard({ article, locale, readingTime, words = '' }: {
  article: Pick<Article, 'slug' | 'image' | 'title' | 'body' | 'publishedAt'>;
  locale: Locale;
  /** The dictionary's `articles.readingTime`, "{count} phút đọc". */
  readingTime: Dictionary['articles']['readingTime'];
  /**
   * The typed words of a Search, coloured in the title wherever they appear, as the results draw it (`1336:33405`, `1351:24038`);
   * leave out on the Knowledge list, where the title is one colour (`1090:1435`).
   */
  words?: string;
}) {
  return (
    <Link
      href={`/${locale}/articles/${article.slug}`}
      className="flex h-full flex-col gap-3.5 rounded-[20px] border border-neutral-5 bg-white p-2 shadow-card-1 outline-none focus-visible:ring-2 focus-visible:ring-primary-4 lg:px-4 lg:pt-4 lg:pb-5"
    >
      <span className="relative block h-50 shrink-0 overflow-hidden rounded-xl">
        <Image src={article.image} alt="" fill sizes="(max-width: 767px) 100vw, (max-width: 1023px) 50vw, 33vw" className="object-cover" />
      </span>
      <span className="flex flex-col gap-2">
        {/* Two lines tall even when the title is one, as drawn. */}
        <span className="min-h-12 text-body-16 text-neutral-1 lg:min-h-15 lg:text-body-20">
          {matchedParts(article.title[locale], words).map((part, i) =>
            part.matched ? <mark key={i} className="bg-transparent text-primary-4">{part.text}</mark> : part.text,
          )}
        </span>
        <span className="text-body-14 text-neutral-3">
          {fill(readingTime, { count: readingMinutes(article.body[locale]) })} · {formatDate(article.publishedAt)}
        </span>
      </span>
    </Link>
  );
}
