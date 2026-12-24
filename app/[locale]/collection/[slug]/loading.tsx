'use client';
import { PageContainer } from '@/components/layout/page-container';
import { PageTransition } from '@/components/layout/page-transition';
import { useKnown } from '@/components/prototype/arrival';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils/cn';
import { visitStorage } from '@/lib/utils/browser-storage';
import { browserMarks } from '@/lib/products/listing-marks';

// One step darker than the kit's: on white the kit's grey hardly shows, and this is the answer to the tap.
const Grey = ({ className }: { className: string }) => <Skeleton className={cn('bg-neutral-5', className)} />;
const CARD = 'flex flex-col gap-2 rounded-2xl bg-white p-1 shadow-card-1 lg:gap-3 lg:border lg:border-neutral-5 lg:p-2';

/** PROTOTYPE (#579). The product list's outline: crumb, banner, filter column, toolbar and the cards of the first view. */
export default function Loading() {
  if (!useKnown()) return null;
  const hidden = typeof document !== 'undefined' && browserMarks().filtersHidden;
  const closed = typeof document !== 'undefined' && visitStorage.getItem('vivimoon-power-box-hidden') === '1';
  return (
    <PageTransition>
      <PageContainer className="pt-3 lg:pt-4 lg:pb-20" aria-busy>
        <Grey className="h-4 w-52 lg:h-6" />
        <Grey className="mt-3 mb-4 aspect-[2721/497] rounded-xl lg:mt-10 lg:mb-10 lg:rounded-[40px]" />
        <div className="mb-4 hidden lg:block"><Grey className="h-10 w-40" /></div>
        <div className="flex items-start gap-10">
          <div className={cn('hidden w-74 shrink-0 flex-col gap-4', !hidden && 'lg:flex')}>
            {Array.from({ length: 6 }, (_, i) => <Grey key={i} className="h-14 w-full" />)}
          </div>
          <div className="min-w-0 flex-1">
            {closed ? null : <Grey className="mb-3 h-[149px] w-full lg:hidden" />}
            <div className="mb-6 flex flex-wrap items-center justify-between gap-y-6 lg:mb-10">
              <Grey className="order-1 h-10 w-28 lg:hidden" />
              <Grey className="order-2 h-10 w-30 lg:w-60" />
              <Grey className="order-3 h-11 w-full lg:order-1 lg:w-96" />
            </div>
            <div className={cn('grid grid-cols-2 gap-x-2 gap-y-4 lg:gap-x-5 lg:gap-y-10', hidden ? 'lg:grid-cols-4' : 'lg:grid-cols-3')}>
              {Array.from({ length: 8 }, (_, i) => (
                <div key={i} className={CARD}>
                  <Grey className="aspect-square rounded-2xl" />
                  <Grey className="h-6 w-3/4 lg:h-7" />
                  <Grey className="h-4 w-1/2 lg:h-5" />
                  <Grey className="h-6 w-2/3 lg:h-7" />
                  <Grey className="h-19 w-full lg:h-9" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </PageContainer>
    </PageTransition>
  );
}
