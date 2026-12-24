import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';
import { Arrive } from '@/components/layout/arrive';
import { PageContainer } from '@/components/layout/page-container';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { pageMetadata } from '@/lib/seo/page-metadata';

type SearchParams = Record<string, string | string[] | undefined>;
export type EmptyTitledPageProps = { params: Promise<{ locale: string }>; searchParams: Promise<SearchParams> };

/**
 * A page that is its title inside the Site Shell and nothing else, for an address the
 * drawn header, footer or Knowledge list links to before its page is designed (spec #326, ADR 0034).
 * No "coming soon" copy: none is drawn. The title is also the document title.
 *
 * Returns the route's two exports, so each address is one line naming its path and its title.
 */
export function emptyTitledPage(path: string, titleOf: (dict: Dictionary, searchParams: SearchParams) => string) {
  async function read({ params, searchParams }: EmptyTitledPageProps) {
    const { locale } = await params;
    if (!isLocale(locale)) notFound();
    return { locale, title: titleOf(getDictionary(locale), await searchParams) };
  }

  async function generateMetadata(props: EmptyTitledPageProps): Promise<Metadata> {
    return pageMetadata({ ...(await read(props)), path, listed: true });
  }

  async function EmptyTitledPage(props: EmptyTitledPageProps) {
    const { title } = await read(props);
    return (
      <PageTransition>
        <Arrive />
        {/* So short that a scrolled page's place still shows its start, which Next would leave there. */}
        <PageTop />
        <PageContainer className="pb-34 md:pb-38">
          <h1 data-arrive className="text-3xl font-semibold tracking-tight md:text-4xl">{title}</h1>
        </PageContainer>
      </PageTransition>
    );
  }

  return { Page: EmptyTitledPage, generateMetadata };
}
