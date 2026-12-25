import Link from 'next/link';
import { FadeImage } from '@/components/layout/fade-image';
import type { Article } from '@/lib/api/schemas/editorial';
import { readingMinutes } from '@/lib/editorial/reading-time';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import type { PanelLinkProps } from './panel-link';

/**
 * One Article as a row in the search panel ("Search/ Article row", `1333:1345`): picture, title on up to two lines and
 * "Bài viết · 6 phút đọc", all one link to the Article's page. In a list or in Search results use `ArticleCard`; on a phone's
 * Knowledge pages `KnowledgeArticleRow`.
 *
 * @summary An Article as a small row with its picture and reading time, opening its page.
 */
export function ArticleRow({ article, locale, dict, ...link }: PanelLinkProps & {
  article: Pick<Article, 'slug' | 'image' | 'title' | 'body'>;
  locale: Locale;
  dict: Dictionary;
}) {
  return (
    <Link
      {...link}
      href={`/${locale}/articles/${article.slug}`}
      className="flex items-center gap-3 rounded-xl p-2 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      <span className="relative h-14 w-22 shrink-0 overflow-hidden rounded-lg bg-muted">
        <FadeImage src={article.image} alt="" fill sizes="88px" className="object-cover" />
      </span>
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="line-clamp-2 text-body-14 text-neutral-1">{article.title[locale]}</span>
        <span className="truncate text-body-12 text-neutral-3">
          {dict.search.panel.article} · {fill(dict.articles.readingTime, { count: readingMinutes(article.body[locale]) })}
        </span>
      </span>
    </Link>
  );
}
