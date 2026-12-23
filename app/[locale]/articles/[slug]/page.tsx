import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { editorial } from '@/lib/api/resources/editorial';
import { minutesAndDate } from '@/lib/editorial/minutes-and-date';
import { ArticleCard } from '@/components/commerce/article-card';
import { BodyBlocks, BodyPicture } from '@/components/commerce/body-blocks';
import { KnowledgeArticleRow } from '@/components/commerce/knowledge-article-row';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { pageMetadata } from '@/lib/seo/page-metadata';

/** How many related Articles show, however many the read returns (`2301:67448`, `1141:12809`). */
const RELATED_SHOWN = 3;

export async function generateMetadata({ params }: { params: Promise<{ locale: string; slug: string }> }): Promise<Metadata> {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const article = await editorial.getArticleBySlug(slug);
  if (!article) notFound();
  return pageMetadata({ locale, path: `/articles/${slug}`, title: article.title[locale], listed: true });
}

/**
 * One Article (`1091:1424`, phone `1141:12746`): the breadcrumb back to the Knowledge list, the title, its Reading Time and date,
 * the picture, the text, then the related Articles, as cards on desktop and as rows on a phone.
 */
export default async function ArticlePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const [article, answer] = await Promise.all([editorial.getArticleBySlug(slug), editorial.listRelatedArticles(slug)]);
  if (!article) notFound();

  const dict = getDictionary(locale);
  const t = dict.articles;
  const related = answer.slice(0, RELATED_SHOWN);

  return (
    <PageTransition>
      {/* `data-footer-flush`: the frames draw the footer straight under the last section's own bottom padding. */}
      <PageContainer data-footer-flush className="pt-3 pb-0 md:px-4 md:pt-3 md:pb-0 lg:px-10 lg:pt-4">
        {/* "Kiến thức" on a phone too, where the frame draws "Sản phẩm" (spec #499, Departs from Figma row 2). */}
        <Breadcrumb aria-label={dict.common.breadcrumb}>
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink render={<Link href={`/${locale}/articles`} />}>{t.title}</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem><BreadcrumbPage>{t.articleCrumb}</BreadcrumbPage></BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>

        <article className="mx-auto mt-5 flex max-w-200 flex-col gap-3 pb-6 lg:mt-10 lg:gap-8 lg:pb-24">
          <header className="flex flex-col gap-3 lg:gap-4">
            {/* `text-wrap`: the frames fill the first line; headings are balanced everywhere else. */}
            <h1 className="text-wrap wrap-break-word text-title-20 text-neutral-1 lg:text-title-48">{article.title[locale]}</h1>
            <p className="text-body-12 text-neutral-3 lg:text-body-14">
              {minutesAndDate(article, locale, t.readingTime)}
            </p>
          </header>
          {/* Its real proportions on a phone, where the frame stretches it (Departs from Figma row 23). */}
          <BodyPicture src={article.image} alt="" loading="eager" />
          <BodyBlocks blocks={article.body[locale]} />
        </article>

        {related.length > 0 ? (
          <section className="flex flex-col gap-4 pt-4 pb-10 lg:gap-10 lg:pt-18 lg:pb-20">
            <h2 className="text-title-20 text-neutral-1 lg:text-title-48">{t.relatedTitle}</h2>
            <ul className="grid grid-cols-3 gap-6 max-lg:hidden">
              {related.map((other) => (
                <li key={other.slug}><ArticleCard article={other} locale={locale} readingTime={t.readingTime} /></li>
              ))}
            </ul>
            <ul className="flex flex-col gap-4 lg:hidden">
              {related.map((other) => (
                <li key={other.slug}><KnowledgeArticleRow article={other} locale={locale} dict={dict} /></li>
              ))}
            </ul>
          </section>
        ) : null}
      </PageContainer>
    </PageTransition>
  );
}
