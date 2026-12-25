import { notFound } from 'next/navigation';
import { LeadArticle } from '@/components/commerce/lead-article';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { editorial } from '@/lib/api/resources/editorial';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ListHead } from './list-head';

/** The head below reads the query in the browser's hooks, so the route is not built ahead. */
export const dynamic = 'force-dynamic';

/**
 * What stands above the Knowledge list's loading screen: a phone's head, and the Lead Article, a first visit's largest paint (#587). A
 * layout is not told whether the list is narrowed, so it asks for the Lead Article each time, and `ListHead` leaves it out.
 */
export default async function KnowledgeLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  const { featured } = await editorial.listArticles({ start: 0, size: 1 });
  return (
    <>
      <PageTransition>
        <div>
          <ListHead
            locale={locale}
            t={dict.articles}
            lead={featured ? (
              <PageContainer className="pt-4 pb-8 md:pt-4 md:pb-8 lg:pt-14 lg:pb-18 xl:px-30">
                <LeadArticle article={featured} locale={locale} dict={dict} />
              </PageContainer>
            ) : null}
          />
        </div>
      </PageTransition>
      {children}
    </>
  );
}
