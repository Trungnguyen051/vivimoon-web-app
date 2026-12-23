import Image from 'next/image';
import Link from 'next/link';
import type { Article } from '@/lib/api/schemas/editorial';
import { readingMinutes } from '@/lib/editorial/reading-time';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatDate } from '@/lib/utils/format';

/**
 * An Article as a row on a phone's Knowledge pages (`1141:12655`; under an Article `1141:12811`): picture, its Reading Theme's
 * short label, title, then author, Reading Time and date, all one link to the Article's page. On desktop use `ArticleCard`; in
 * the search panel use its own smaller `ArticleRow`.
 *
 * @summary An Article as a phone's row: picture, Reading Theme, title, author, reading time and date.
 */
export function KnowledgeArticleRow({ article, locale, dict }: {
  article: Pick<Article, 'slug' | 'image' | 'title' | 'body' | 'publishedAt' | 'author' | 'readingTheme'>;
  locale: Locale;
  dict: Pick<Dictionary, 'articles'>;
}) {
  const t = dict.articles;
  return (
    <Link
      href={`/${locale}/articles/${article.slug}`}
      className="flex items-start gap-3 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-primary-4"
    >
      <span className="relative h-22 w-30 shrink-0 overflow-hidden rounded-xl bg-neutral-5">
        <Image src={article.image} alt="" fill sizes="120px" className="object-cover" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1 wrap-break-word">
        <span className="text-body-12 text-primary-4 uppercase">{t.readingThemesShort[article.readingTheme]}</span>
        <span className="text-body-14 text-neutral-1">{article.title[locale]}</span>
        <span className="text-body-12 text-neutral-3">
          {article.author} · {fill(t.readingTime, { count: readingMinutes(article.body[locale]) })} · {formatDate(article.publishedAt)}
        </span>
      </span>
    </Link>
  );
}
