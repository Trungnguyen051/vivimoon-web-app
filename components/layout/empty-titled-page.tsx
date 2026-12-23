import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';

type SearchParams = Record<string, string | string[] | undefined>;
export type EmptyTitledPageProps = { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> };

/**
 * A page that is its title inside the Site Shell and nothing else, for an address the
 * drawn header, footer or Knowledge list links to before its page is designed (spec #326, ADR 0034).
 * No "coming soon" copy: none is drawn. The title is also the document title.
 *
 * Returns the route's two exports, so each address is one line naming its title.
 */
export function emptyTitledPage(titleOf: (dict: Dictionary, searchParams: SearchParams) => string) {
  async function title({ params, searchParams }: EmptyTitledPageProps): Promise<string> {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    return titleOf(getDictionary(locale), await searchParams);
  }

  async function generateMetadata(props: EmptyTitledPageProps): Promise<Metadata> {
    return { title: await title(props) };
  }

  async function EmptyTitledPage(props: EmptyTitledPageProps) {
    return (
      <PageTransition>
        <PageContainer>
          <h1 className="text-3xl font-semibold tracking-tight md:text-4xl">{await title(props)}</h1>
        </PageContainer>
      </PageTransition>
    );
  }

  return { Page: EmptyTitledPage, generateMetadata };
}
