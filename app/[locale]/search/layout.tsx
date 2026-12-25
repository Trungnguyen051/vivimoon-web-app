import { notFound } from 'next/navigation';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SearchHead } from './search-head';

/** The head below reads the query in the browser's hooks, so the route is not built ahead. */
export const dynamic = 'force-dynamic';

/** What stands above the results' loading screen: the title and the field, which need no read. */
export default async function SearchLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { resultsFor, title, field } = getDictionary(locale).search;
  return (
    <>
      <PageTransition>
        <PageContainer className="flex flex-col gap-2 pt-5 pb-0 md:pt-5 md:pb-0 lg:gap-3 lg:pt-8">
          <SearchHead locale={locale} dict={{ resultsFor, title, field }} />
        </PageContainer>
      </PageTransition>
      {children}
    </>
  );
}
