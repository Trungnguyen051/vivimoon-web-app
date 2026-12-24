import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { editorial } from '@/lib/api/resources/editorial';
import { readArticle } from '@/lib/editorial/read-article';
import { ArticleCard } from '@/components/commerce/article-card';
import { BodyBlocks } from '@/components/commerce/body-blocks';
import { KnowledgeArticleRow } from '@/components/commerce/knowledge-article-row';
import { Arrive } from '@/components/layout/arrive';
import { PageContainer } from '@/components/layout/page-container';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { pageMetadata, titleFromRead } from '@/lib/seo/page-metadata';

/** How many related Articles show, however many the read returns (`2301:67448`, `1141:12809`). */
const RELATED_SHOWN = 3;

export const generateMetadata = titleFromRead(async ({ params }: { params: Promise<{ locale: string; slug: string }> }) => {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const article = await readArticle(slug);
  if (!article) notFound();
  return pageMetadata({ locale, path: `/articles/${slug}`, title: article.title[locale], listed: true });
});

/**
 * One Article (`1091:1424`, phone `1141:12746`): under the layout's breadcrumb, title and picture, the text, then the related
 * Articles, as cards on desktop and as rows on a phone.
 */
export default async function ArticlePage({ params }: { params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();

  const [article, answer] = await Promise.all([readArticle(slug), editorial.listRelatedArticles(slug)]);
  if (!article) notFound();

  const dict = getDictionary(locale);
  const t = dict.articles;
  const related = answer.slice(0, RELATED_SHOWN);

  return (
    <PageTransition>
      <Arrive />
      <PageTop />
      <PageContainer className="pt-3 pb-0 md:px-4 md:pt-3 md:pb-0 lg:px-10 lg:pt-8">
        <article aria-labelledby="article-title" className="mx-auto max-w-200 pb-6 lg:pb-24">
          <BodyBlocks blocks={article.body[locale]} />
        </article>

        {related.length > 0 ? (
          <section data-arrive className="flex flex-col gap-4 pt-4 pb-10 lg:gap-10 lg:pt-18 lg:pb-20">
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
