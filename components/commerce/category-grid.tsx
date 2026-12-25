import Link from 'next/link';
import Image from 'next/image';
import { ArrowRight } from '@untitledui/icons';
import { FadeImage } from '@/components/layout/fade-image';
import { buttonVariants } from '@/components/ui/button';
import { PageContainer } from '@/components/layout/page-container';
import { cn } from '@/lib/utils/cn';
import occasionLens from '@/assets/products-home/occ-lens.png';
import { SwipeRow } from './swipe-row';

/** A tile already resolved to one locale. `id` is its identity: label, href and image are all content and any can repeat. */
export type CategoryTile = { id: string; label: string; href: string; image: string };

const LOOK = {
  /** "Lens cho từng khoảnh khắc" (Figma `1094:5687`, mobile `1122:195`): a row that scrolls on both widths. */
  occasion: { title: 'text-title-28 lg:max-w-195 lg:text-title-64', row: 'gap-3 lg:gap-10', progress: false },
  /** "Lens cho mọi make-up look" (Figma `1094:5729`, mobile `1157:41980`): four across on desktop. */
  look: { title: 'text-title-32 lg:text-title-64', row: 'gap-3 lg:mx-0 lg:w-full lg:gap-6 lg:overflow-visible lg:px-0', progress: true },
} as const;

function SeeLenses({ label, className }: { label: string; className?: string }) {
  return (
    <span className={cn('flex items-center gap-2.5 text-body-14 text-primary-5 lg:text-body-18', className)}>
      {label}
      <ArrowRight aria-hidden className="size-6" />
    </span>
  );
}

/**
 * A Products Home section of picture tiles, each opening the product list with one filter on: the
 * Occasions (`look="occasion"`) or the makeup looks (`look="look"`). Title and text above, "Xem tất
 * cả" beside them on desktop and under the row on a phone, as each frame draws. For counted colour
 * and duration tiles use `ShopByFilter`.
 *
 * @summary A titled row of picture tiles for Occasions or makeup looks, swiped on a phone.
 */
export function CategoryGrid({
  look, items, title, body, viewAllHref, viewAllLabel, seeLensesLabel,
}: {
  look: keyof typeof LOOK;
  items: CategoryTile[];
  title: string;
  body: string;
  /** Every "Xem tất cả" opens the product list unfiltered. */
  viewAllHref: string;
  viewAllLabel: string;
  /** "Xem lens", the line under each tile's label. */
  seeLensesLabel: string;
}) {
  const style = LOOK[look];
  const viewAll = (className: string) => (
    <Link href={viewAllHref} className={cn(buttonVariants({ size: 'lg' }), className)}>{viewAllLabel}</Link>
  );

  return (
    <section>
      <PageContainer className="flex flex-col items-center gap-8 py-10 lg:gap-10 lg:py-20">
        <div className="flex w-full flex-col gap-2 text-center lg:flex-row lg:items-start lg:justify-between lg:gap-4 lg:text-left">
          <h2 className={cn('text-neutral-1', style.title)}>{title}</h2>
          <div className="flex flex-col items-center gap-4 lg:max-w-141 lg:items-end lg:text-right">
            <p className="text-body-14 text-neutral-2 lg:text-body-20">{body}</p>
            {/* One link per width: on a phone the frame draws it under the row. */}
            {viewAll('max-lg:hidden')}
          </div>
        </div>

        <SwipeRow className={style.row} progress={style.progress}>
          {items.map((item) =>
            look === 'occasion' ? (
              <Link key={item.id} href={item.href} className="relative flex h-75 w-55 shrink-0 snap-start flex-col justify-end overflow-hidden rounded-2xl bg-neutral-5 lg:h-130 lg:w-100 lg:rounded-[40px]">
                <FadeImage src={item.image} alt="" fill className="object-cover" sizes="(min-width: 1024px) 400px, 220px" />
                <span className="relative flex flex-col gap-2 bg-linear-to-b from-primary-1/95 to-primary-2 px-3.5 pt-3 pb-3.5 lg:gap-2.5 lg:rounded-t-[20px] lg:border lg:border-white lg:bg-[linear-gradient(10.86deg,#ebddc4_11.68%,#fff0e9_89.59%)] lg:px-10 lg:py-6">
                  <span className="text-body-18 text-neutral-1 lg:text-body-28">{item.label}</span>
                  <SeeLenses label={seeLensesLabel} />
                  {/* The frame lays this lens over every tile: part of the tile's look, not content. */}
                  <Image src={occasionLens} alt="" width={80} height={80} className="absolute -top-7 right-4.5 size-14 lg:-top-9 lg:right-7.5 lg:size-20" />
                </span>
              </Link>
            ) : (
              <Link key={item.id} href={item.href} className="flex w-40 shrink-0 snap-start flex-col gap-2 lg:w-auto lg:flex-1 lg:gap-6">
                <span className="relative h-55 w-full overflow-hidden rounded-t-full rounded-b-[40px] bg-neutral-5 lg:h-120">
                  <FadeImage src={item.image} alt="" fill className="object-cover" sizes="(min-width: 1024px) 25vw, 160px" />
                </span>
                <span className="flex flex-col gap-2 lg:gap-2.5">
                  <span className="min-h-14 text-body-18 text-neutral-1 lg:min-h-0 lg:text-body-28">{item.label}</span>
                  <SeeLenses label={seeLensesLabel} />
                </span>
              </Link>
            ),
          )}
        </SwipeRow>

        {viewAll('h-12 lg:hidden')}
      </PageContainer>
    </section>
  );
}
