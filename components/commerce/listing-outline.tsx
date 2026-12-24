'use client';
import { useSyncExternalStore } from 'react';
import { PageContainer } from '@/components/layout/page-container';
import { Skeleton } from '@/components/ui/skeleton';
import { useSessionFlag } from '@/features/session/session-flag';
import { browserMarks } from '@/lib/products/listing-marks';
import { cn } from '@/lib/utils/cn';
import { pageBoxHidden } from './collection-filters';
import { LISTING_GRID_CLASS } from './listing-frame';

const never = () => () => {};
/** A mark as this browser holds it; the server draws the outline of a first visit without it. */
const useMark = (mark: 'filtersHidden' | 'quizClosed') => useSyncExternalStore(never, () => browserMarks()[mark], () => false);

/** One lens card, as `ProductCard` sizes it. */
const Card = ({ className }: { className?: string }) => (
  <div className={cn('flex flex-col gap-2 rounded-2xl bg-white p-1 shadow-card-1 lg:gap-3 lg:border lg:border-neutral-5 lg:p-2', className)}>
    <Skeleton className="aspect-square rounded-2xl" />
    <div className="flex flex-col gap-1 lg:gap-1.5">
      <Skeleton className="h-6 w-3/4 lg:h-7.5" />
      {/* The spec line takes two lines on a phone. */}
      <Skeleton className="h-8 w-full lg:h-5 lg:w-1/2" />
    </div>
    <Skeleton className="h-7 w-1/2 lg:h-7.5" />
    <Skeleton className="h-19 lg:h-10" />
  </div>
);

/**
 * The product list's loading screen: crumb, banner, filter column, toolbar and a full page of cards in the kit's grey, each
 * the size of what replaces it. It follows what this browser has hidden (the filters, the power box, the quiz card), so
 * nothing moves when the list arrives. It says nothing to Analytics.
 *
 * @summary The outline of the product list while it is read; for one block of loading content use the kit's `Skeleton`.
 */
export function ListingOutline() {
  const filtersHidden = useMark('filtersHidden');
  const quizClosed = useMark('quizClosed');
  const powerBoxHidden = useSessionFlag(pageBoxHidden);
  return (
    <PageContainer aria-hidden data-filters={filtersHidden ? 'hidden' : 'shown'} className="group/listing pt-3 lg:pt-4 lg:pb-20">
      <Skeleton className="h-4 w-52 lg:h-6" />
      <Skeleton className="mt-3 mb-4 aspect-[2721/497] rounded-xl lg:mt-10 lg:mb-10 lg:rounded-[40px]" />
      <Skeleton className="mb-4 hidden h-9.5 w-32 rounded-full lg:block" />
      <div className="flex items-start gap-10">
        <Skeleton className="hidden h-[calc(100dvh-7rem)] w-74 shrink-0 lg:group-data-[filters=shown]/listing:block" />
        <div className="min-w-0 flex-1">
          {powerBoxHidden ? null : <Skeleton className="mb-3 h-36.5 rounded-xl lg:hidden" />}
          <div className="mb-6 flex flex-wrap items-center justify-between gap-y-6 lg:mb-10 lg:gap-y-4">
            <Skeleton className="order-1 h-10 w-23.5 rounded-full lg:hidden" />
            <Skeleton className="order-2 h-10 w-31 lg:h-12 lg:w-60" />
            <Skeleton className="order-3 h-11 w-full lg:order-1 lg:h-14 lg:w-107" />
          </div>
          <div className={cn('grid grid-cols-2', LISTING_GRID_CLASS)}>
            {Array.from({ length: 3 }, (_, i) => <Card key={i} />)}
            {/* The quiz card's tile: a whole row on a phone. Once closed, a ninth lens takes its place on desktop only. */}
            {quizClosed ? <Card className="max-lg:hidden" /> : <Skeleton className="h-103 rounded-2xl max-lg:col-span-2 lg:h-full lg:rounded-3xl" />}
            {Array.from({ length: 5 }, (_, i) => <Card key={i} />)}
            {/* The fourth column, with the filters hidden. */}
            {Array.from({ length: 3 }, (_, i) => <Card key={i} className="hidden lg:group-data-[filters=hidden]/listing:flex" />)}
          </div>
          {/* The page numbers. */}
          <Skeleton className="mx-auto mt-6 h-8 w-60 lg:mt-10" />
        </div>
      </div>
    </PageContainer>
  );
}
