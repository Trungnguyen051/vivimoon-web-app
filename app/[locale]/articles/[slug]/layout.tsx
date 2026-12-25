import Link from 'next/link';
import { notFound } from 'next/navigation';
import { BodyPicture } from '@/components/commerce/body-blocks';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import {
  Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { minutesAndDate } from '@/lib/editorial/minutes-and-date';
import { readArticle } from '@/lib/editorial/read-article';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

/**
 * What stands above the Article's loading screen: the breadcrumb, the title, its Reading Time and date, and the picture. An unknown
 * Article is still answered 404, and a first visit shows its largest paint as early as without a loading screen (#587).
 */
export default async function ArticleLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string; slug: string }> }) {
  const { locale, slug } = await params;
  if (!isLocale(locale)) notFound();
  const article = await readArticle(slug);
  if (!article) notFound();
  const dict = getDictionary(locale);
  const t = dict.articles;
  return (
    <>
      <PageTransition>
        <PageContainer className="pt-3 pb-0 md:px-4 md:pt-3 md:pb-0 lg:px-10 lg:pt-4">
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
          <div className="mx-auto mt-5 flex max-w-200 flex-col gap-3 lg:mt-10 lg:gap-8">
            <header className="flex flex-col gap-3 lg:gap-4">
              {/* `text-wrap`: the frames fill the first line; headings are balanced everywhere else. */}
              <h1 id="article-title" className="text-wrap wrap-break-word text-title-20 text-neutral-1 lg:text-title-48">{article.title[locale]}</h1>
              <p className="text-body-12 text-neutral-3 lg:text-body-14">
                {minutesAndDate(article, locale, t.readingTime)}
              </p>
            </header>
            {/* Its real proportions on a phone, where the frame stretches it (Departs from Figma row 23). */}
            <BodyPicture src={article.image} alt="" loading="eager" />
          </div>
        </PageContainer>
      </PageTransition>
      {children}
    </>
  );
}
