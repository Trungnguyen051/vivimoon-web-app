'use client';
import { useSearchParams } from 'next/navigation';
import { PageContainer } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { SEARCH_PAGE_SIZES, type SearchTab } from '@/lib/api/schemas/search';
import { CARDS_PER_PAGE, readArticleList, ROWS_PER_STEP } from '@/lib/editorial/list-url';
import { readSearch } from '@/lib/search/search-url';
import { cn } from '@/lib/utils/cn';
import { paramsOf } from '@/lib/utils/search-params';
import { LensCardOutline } from './listing-outline';

/** As many of an outline's parts as the page holds. */
const times = (count: number, part: (i: number) => React.ReactNode) => Array.from({ length: count }, (_, i) => part(i));

/** One Article, as `ArticleCard` sizes it. */
const Card = () => (
  <div className="flex flex-col gap-3.5 rounded-[20px] border border-neutral-5 bg-white p-2 shadow-card-1 lg:px-4 lg:pt-4 lg:pb-5">
    <Skeleton className="h-50 rounded-xl" />
    <div className="flex flex-col gap-2">
      <Skeleton className="h-12 lg:h-15" />
      <Skeleton className="h-5 w-1/2" />
    </div>
  </div>
);

/** One Article, as `KnowledgeArticleRow` sizes it. */
const Row = () => (
  <div className="flex gap-3">
    <Skeleton className="h-22 w-30 shrink-0 rounded-xl" />
    <div className="flex flex-1 flex-col gap-1">
      <Skeleton className="h-4 w-1/2" />
      <Skeleton className="h-10" />
      <Skeleton className="h-4 w-3/4" />
    </div>
  </div>
);

/** A paragraph of a body, its last line short. */
const Paragraph = () => (
  <div className="flex flex-col gap-2 lg:gap-3">
    {times(4, (i) => <Skeleton key={i} className="h-3 last:w-2/3 lg:h-4" />)}
  </div>
);

const TAB_WIDTHS = ['w-15 lg:w-22', 'w-15 lg:w-22', 'w-15 lg:w-22'];

/**
 * The results' loading screen, under the layout's title and field: the tabs, then what the asked tab holds, each the size of what
 * replaces it. It reads the tab from the address and says nothing to Analytics.
 *
 * @summary The outline of the Search results while they are read; for the product list use `ListingOutline`.
 */
export function SearchOutline() {
  const tab: SearchTab = readSearch(paramsOf(useSearchParams()))?.tab ?? 'all';
  const { lenses, articles } = SEARCH_PAGE_SIZES[tab];
  const block = 'flex flex-col gap-6 lg:gap-8';
  const heading = tab === 'all' ? <Skeleton className="h-9 w-32 lg:h-12 lg:w-44" /> : null;
  return (
    <PageContainer aria-hidden className="flex flex-col gap-6 pt-6 pb-8 md:pt-6 md:pb-8 lg:gap-8 lg:pt-8 lg:pb-20">
      <div className="flex h-[33.5px] items-center gap-6 border-b border-neutral-5 lg:h-[51px] lg:gap-8">
        {TAB_WIDTHS.map((width, i) => <Skeleton key={i} className={cn('h-4 lg:h-6', width)} />)}
      </div>
      {tab === 'lens' ? <Skeleton className="h-10 w-31 self-end lg:mb-2 lg:h-12 lg:w-60" /> : null}
      {lenses > 0 ? (
        <div className={block}>
          {heading}
          <div className="grid grid-cols-2 gap-2.75 md:grid-cols-3 lg:grid-cols-4 lg:gap-4">{times(lenses, (i) => <LensCardOutline key={i} />)}</div>
        </div>
      ) : null}
      {articles > 0 ? (
        <div className={block}>
          {heading}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6">{times(articles, (i) => <Card key={i} />)}</div>
        </div>
      ) : null}
    </PageContainer>
  );
}

/**
 * The Knowledge list's loading screen, under the layout's head and Lead Article: the Makeup Looks, then desktop's cards or a phone's
 * rows. While a Reading Theme or a search narrows the list a phone has no Makeup Looks, nor has its outline.
 *
 * @summary The outline of the Knowledge list while it is read; for one Article use `ArticleOutline`.
 */
export function KnowledgeOutline() {
  const { theme, q } = readArticleList(paramsOf(useSearchParams()));
  return (
    <div aria-hidden>
      <div className={cn('flex flex-col gap-4 overflow-hidden bg-primary-1 px-4 py-8 md:px-10 lg:gap-10 lg:pt-18 lg:pb-20', (theme || q) && 'max-lg:hidden')}>
        <div className="flex flex-col gap-1 lg:gap-2">
          <Skeleton className="h-7.5 w-3/4 lg:h-17 lg:w-150" />
          <Skeleton className="h-10 lg:h-6 lg:w-100" />
        </div>
        <div className="flex gap-3 lg:gap-6">
          {times(5, (i) => (
            <div key={i} className="flex w-50 shrink-0 flex-col gap-2.5 rounded-[20px] bg-white px-2 pt-2 pb-3 shadow-card-1 lg:w-70.5 lg:gap-4 lg:px-3 lg:pt-3 lg:pb-5">
              <Skeleton className="h-62 rounded-xl lg:h-85" />
              <div className="flex flex-col gap-1 px-1 lg:gap-2">
                <Skeleton className="h-5 lg:h-7.5" />
                <Skeleton className="h-4 w-3/4 lg:h-5" />
              </div>
            </div>
          ))}
        </div>
        <Skeleton className="h-5 w-36 lg:hidden" />
      </div>
      <PageContainer className="flex flex-col gap-4 py-8 md:py-8 lg:gap-10 lg:pt-18 lg:pb-20">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7.5 w-40 lg:h-17 lg:w-90" />
          <Skeleton className="h-7.5 w-28 lg:hidden" />
        </div>
        <div className="grid grid-cols-3 gap-6 max-lg:hidden">{times(CARDS_PER_PAGE, (i) => <Card key={i} />)}</div>
        <div className="flex flex-col divide-y divide-neutral-5 lg:hidden">
          {times(ROWS_PER_STEP, (i) => <div key={i} className="py-4 first:pt-0 last:pb-0"><Row /></div>)}
        </div>
      </PageContainer>
    </div>
  );
}

/**
 * An Article's loading screen, under the layout's title and picture: its text, then three related Articles, as cards on desktop and as
 * rows on a phone.
 *
 * @summary The outline of an Article's text and related Articles; for a Policy use `PolicyOutline`, for a Guide `GuideOutline`.
 */
export function ArticleOutline() {
  return (
    <PageContainer aria-hidden className="pt-3 pb-0 md:px-4 md:pt-3 md:pb-0 lg:px-10 lg:pt-8">
      <div className="mx-auto flex max-w-200 flex-col gap-5 pb-6 lg:gap-10 lg:pb-24">{times(3, (i) => <Paragraph key={i} />)}</div>
      <div className="flex flex-col gap-4 pt-4 pb-10 lg:gap-10 lg:pt-18 lg:pb-20">
        <Skeleton className="h-7.5 w-48 lg:h-17 lg:w-110" />
        <div className="grid grid-cols-3 gap-6 max-lg:hidden">{times(3, (i) => <Card key={i} />)}</div>
        <div className="flex flex-col gap-4 lg:hidden">{times(3, (i) => <Row key={i} />)}</div>
      </div>
    </PageContainer>
  );
}

/**
 * A Guide's loading screen, under the layout's title and opening note: its steps, each a picture beside its text, above it on a phone.
 *
 * @summary The outline of a Guide's steps; for an Article use `ArticleOutline`.
 */
export function GuideOutline() {
  return (
    <PageContainer aria-hidden className="pt-0 pb-34 md:pt-0 md:pb-38">
      <div className="flex flex-col gap-8 pt-10 pb-12">
        <Skeleton className="h-7 w-40" />
        {times(5, (i) => (
          <div key={i} className="grid gap-4 sm:grid-cols-[200px_1fr] sm:items-start">
            <Skeleton className="aspect-[4/3] rounded-xl" />
            <div className="flex flex-col gap-2">
              <Skeleton className="h-6 w-1/2" />
              <Skeleton className="h-18 md:h-12" />
            </div>
          </div>
        ))}
      </div>
    </PageContainer>
  );
}

/**
 * A Policy's loading screen, under the layout's title and picture: its text. A Policy whose text has not arrived has none, and the
 * layout, which knows, takes the outline away (`data-textless`).
 *
 * @summary The outline of a Policy's text; for an Article use `ArticleOutline`.
 */
export function PolicyOutline() {
  return (
    <PageContainer aria-hidden className="peer-data-textless/policy:hidden pt-4 pb-10 md:px-4 md:pt-4 md:pb-10 lg:px-10 lg:pt-8 lg:pb-24">
      <div className="mx-auto flex max-w-200 flex-col gap-5 lg:gap-10">{times(6, (i) => <Paragraph key={i} />)}</div>
    </PageContainer>
  );
}

/**
 * The loading screen of a page that is its title and nothing else (`emptyTitledPage`): the Makeup Looks page and the accessories.
 * `isLong`: the title takes two lines on a phone.
 *
 * @summary The outline of a title-only page.
 */
export function EmptyTitledOutline({ isLong }: { isLong?: boolean }) {
  return (
    <PageContainer aria-hidden className="pb-34 md:pb-38">
      <Skeleton className={cn('h-9 w-3/5 md:h-10 md:w-100', isLong && 'max-md:h-18 max-md:w-4/5')} />
    </PageContainer>
  );
}
