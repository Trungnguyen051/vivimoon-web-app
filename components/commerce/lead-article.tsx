import Link from 'next/link';
import { ChevronRight } from '@untitledui/icons';
import { FadeImage } from '@/components/layout/fade-image';
import { buttonVariants } from '@/components/ui/button';
import type { Article } from '@/lib/api/schemas/editorial';
import { minutesAndDate } from '@/lib/editorial/minutes-and-date';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * The Lead Article at the top of the Knowledge list: the one the API features (desktop `1088:1459`, phone `1141:12558`).
 * Picture, its Reading Theme and "NỔI BẬT", title, excerpt, author, Reading Time and date, and "Đọc ngay". It has no page
 * gutter of its own. For any other Article use `ArticleCard` or, on a phone, `KnowledgeArticleRow`.
 *
 * @summary The featured Article, large, with a button that opens it.
 */
export function LeadArticle({ article, locale, dict }: {
  article: Article;
  locale: Locale;
  dict: Pick<Dictionary, 'articles'>;
}) {
  const t = dict.articles;
  const href = `/${locale}/articles/${article.slug}`;
  return (
    <section className="flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-14">
      {/* The title and the button beside it already lead here: named, this would be a third link to the same place in a
          screen reader's list, and unnamed and focusable an unnamed link. So it is neither. */}
      <Link
        href={href}
        aria-hidden="true"
        tabIndex={-1}
        className="relative block h-52.5 w-full overflow-hidden rounded-2xl bg-neutral-5 lg:h-105 lg:w-auto lg:min-w-0 lg:flex-680 lg:rounded-3xl"
      >
        <FadeImage src={article.image} alt="" fill preload sizes="(max-width: 1023px) 100vw, 60vw" className="object-cover" />
      </Link>
      <div className="flex min-w-0 flex-col items-start gap-3 lg:flex-464 lg:gap-4">
        <p className="text-body-12 text-primary-4 uppercase lg:text-body-14">{t.readingThemes[article.readingTheme]} · {t.featured}</p>
        <h2 className="text-title-20 text-wrap text-neutral-1 lg:text-title-32">
          <Link href={href} className="rounded-sm outline-none focus-visible:ring-3 focus-visible:ring-ring/50">{article.title[locale]}</Link>
        </h2>
        {/* The frame's text reads "Mô tả ngắn 2–3 dòng: …"; the Article's excerpt stands there (spec #499, Departs from Figma row 8). */}
        <p className="text-body-14 text-neutral-2 lg:text-body-16">{article.excerpt[locale]}</p>
        <p className="text-body-12 text-neutral-3 lg:text-body-14">{article.author} · {minutesAndDate(article, locale, t.readingTime)}</p>
        <Link href={href} className={buttonVariants({ size: 'lg', className: 'max-lg:h-9 max-lg:px-4 max-lg:text-body-14 max-lg:shadow-none' })}>
          {t.readNow}
          <ChevronRight aria-hidden className="max-lg:hidden" />
        </Link>
      </div>
    </section>
  );
}
