'use client';
import { PageContainer } from '@/components/layout/page-container';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { LENS_THUMBNAILS_CLASS, LENS_VIEWER_CLASS, LensPicture, LensPictureBox } from './lens-viewer';
import { PLACEMENTS } from './rx-selector';

const { eyes, chips } = PLACEMENTS.page;
/** The buy box's thin lines, which a phone does not draw. */
const RULE = <Separator className="bg-neutral-5 max-lg:hidden" />;

/** One eye's powers: its title and a grey block that takes the rows its chips (44x32) take. */
const PowerGrid = ({ powerCount }: { powerCount: number }) => (
  <div className="flex min-w-0 flex-col gap-2">
    <Skeleton className="h-5 w-24 lg:h-6" />
    <div className={chips}>
      {Array.from({ length: powerCount }, (_, i) => <Skeleton key={i} className="h-8 w-11" />)}
    </div>
  </div>
);

/**
 * The product page's loading screen: the lens's real main picture, which a tapped card's picture grows into, and the rest of the first
 * view in the kit's grey, each part the size of what replaces it. The name and the spec line are there unseen, so they wrap as they will.
 * The phone's sticky bar has no outline: it comes with the page. It says nothing to Analytics.
 *
 * @summary The outline of the product page while it is read; for one block of loading content use the kit's `Skeleton`.
 */
export function ProductOutline({ productId, image, pictureCount, name, specLine, requiresRx, powerCount, hasGiftBox }: {
  productId: string;
  /** The lens's first picture. */
  image: string;
  /** How many pictures it has: one draws no thumbnails. */
  pictureCount: number;
  name: string;
  specLine: string;
  /** Without it there is no power box. */
  requiresRx: boolean;
  /** How many powers are on offer: with none, the power box still stands. */
  powerCount: number;
  /** It carries a Gift Box. */
  hasGiftBox: boolean;
}) {
  return (
    // As tall as the screen and more, so that the footer stays out of sight.
    <PageContainer aria-hidden className="min-h-[200dvh] pt-0 pb-8 md:pt-0 md:pb-8 lg:pb-20">
      <div className="py-3 lg:py-4"><Skeleton className="h-4 w-44 lg:h-6 lg:w-96" /></div>
      <div className="flex flex-col gap-5 lg:grid lg:grid-cols-[minmax(0,624px)_minmax(0,1fr)] lg:gap-14 lg:pt-2">
        <div className="flex min-w-0 flex-col gap-4">
          <div className={LENS_VIEWER_CLASS}>
            <LensPictureBox productId={productId}><LensPicture image={image} alt="" tappedFrom={productId} /></LensPictureBox>
            {pictureCount > 1 ? (
              <div className={`${LENS_THUMBNAILS_CLASS} overflow-hidden`}>
                {Array.from({ length: pictureCount }, (_, i) => <Skeleton key={i} className="size-14 shrink-0 lg:size-22" />)}
              </div>
            ) : null}
          </div>
          {hasGiftBox ? <Skeleton className="h-34.5 rounded-sm max-lg:hidden" /> : null}
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 lg:gap-3">
          <div className="flex items-center justify-between gap-3 lg:items-start">
            <Skeleton><p className="invisible text-title-28 lg:text-title-48">{name}</p></Skeleton>
            <Skeleton className="size-10 shrink-0 rounded-full" />
          </div>
          <div className="flex"><Skeleton><p className="invisible text-body-12 lg:text-body-16">{specLine}</p></Skeleton></div>
          <div className="flex flex-col gap-4 lg:mt-3">
            <Skeleton className="h-7.5 w-36 lg:h-10 lg:w-48" />
            {hasGiftBox ? <Skeleton className="h-32.5 rounded-sm lg:hidden" /> : null}
            {requiresRx ? (
              <>
                <Skeleton className="h-11 rounded-xl lg:h-12" />
                {RULE}
                <div className={eyes}>
                  <PowerGrid powerCount={powerCount} />
                  <PowerGrid powerCount={powerCount} />
                </div>
                <Skeleton className="h-4 w-40 lg:h-6 lg:w-60" />
              </>
            ) : null}
            {RULE}
            <div className="flex items-center justify-between gap-4">
              <Skeleton className="h-5 w-20 lg:h-6" />
              <Skeleton className="h-7 w-18.5 lg:h-12 lg:w-27" />
            </div>
            <Skeleton className="h-13 rounded-full max-lg:hidden" />
          </div>
        </div>
      </div>
    </PageContainer>
  );
}
