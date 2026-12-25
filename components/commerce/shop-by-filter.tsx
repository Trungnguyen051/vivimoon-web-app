import Link from 'next/link';
import { ArrowRight } from '@untitledui/icons';
import { FadeImage } from '@/components/layout/fade-image';
import { buttonVariants } from '@/components/ui/button';
import { PageContainer } from '@/components/layout/page-container';

/** A counted tile already resolved to one locale: `count` is the written count ("14 sản phẩm"). */
export type CountedTileCard = { id: string; label: string; count: string; images: string[]; href: string };

/** "theo màu sắc?" between two lines that fade out towards the page's edges. */
function Divider({ children }: { children: string }) {
  return (
    <div className="flex w-full items-center gap-3 lg:gap-6">
      <span aria-hidden className="h-px flex-1 bg-linear-to-l from-neutral-4 to-transparent" />
      <h3 className="text-title-20 text-neutral-1 lg:text-title-32">{children}</h3>
      <span aria-hidden className="h-px flex-1 bg-linear-to-r from-neutral-4 to-transparent" />
    </div>
  );
}

function Count({ children }: { children: string }) {
  return (
    <span className="flex w-full items-center justify-between gap-2">
      <span className="text-body-12 text-neutral-2 lg:text-body-18">{children}</span>
      <ArrowRight aria-hidden className="size-5 shrink-0 text-neutral-2 lg:size-6" />
    </span>
  );
}

/** Two to a row on a phone, all in one row on desktop, as both frames draw. */
const TILE_WIDTH = 'w-[calc((100%-0.5rem)/2)] lg:w-auto lg:flex-1';

/**
 * Products Home's "Bạn đang tìm lens..." (Figma `1094:5744`, mobile `1122:366`): colour tiles
 * with their lens pictures and duration tiles, each with how many lenses it opens, then one
 * "Xem tất cả". For picture tiles (Occasions, makeup looks) use `CategoryGrid`.
 *
 * @summary Colour and duration tiles with counts, each opening the product list with one filter on.
 */
export function ShopByFilter({
  title, byColorLabel, byDurationLabel, viewAllHref, viewAllLabel, colors, durations,
}: {
  title: string;
  /** "theo màu sắc?", the line above the colour tiles. */
  byColorLabel: string;
  /** "hay theo thời hạn", the line above the duration tiles. */
  byDurationLabel: string;
  viewAllHref: string;
  viewAllLabel: string;
  colors: CountedTileCard[];
  /** A duration's label is a number and a unit ("1 Ngày"); the tile sets the number large. */
  durations: CountedTileCard[];
}) {
  return (
    <section>
      <PageContainer className="flex flex-col items-center gap-8 py-10 lg:gap-10 lg:py-20">
        <h2 className="text-center text-title-32 text-neutral-1 lg:text-title-48">{title}</h2>

        {colors.length > 0 ? (
          <div className="flex w-full flex-col gap-4 lg:gap-6">
            <Divider>{byColorLabel}</Divider>
            <ul className="flex flex-wrap gap-2 lg:flex-nowrap lg:gap-4">
              {colors.map((tile) => (
                <li key={tile.id} className={TILE_WIDTH}>
                  <Link href={tile.href} className="isolate flex flex-col items-center">
                    <span className="z-2 -mb-5 flex">
                      {tile.images.map((src, i) => (
                        <FadeImage key={`${tile.id}-${i}`} src={src} alt="" width={56} height={56} className="-mr-3.25 size-10 last:mr-0 lg:size-14" />
                      ))}
                    </span>
                    <span className="z-1 flex w-full flex-col gap-1 rounded-xl border border-neutral-5 bg-white px-5 pt-6 pb-5 shadow-1 lg:gap-2 lg:rounded-3xl">
                      <span className="text-body-14 text-neutral-1 lg:text-body-28">{tile.label}</span>
                      <Count>{tile.count}</Count>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}

        {durations.length > 0 ? (
          <div className="flex w-full flex-col gap-4 lg:gap-6">
            <Divider>{byDurationLabel}</Divider>
            <ul className="flex flex-wrap gap-2 lg:flex-nowrap lg:gap-4">
              {durations.map((tile) => {
                // shortcut: the number is the label's first word, as both locales write it today; have the read carry number and unit if a wording puts it elsewhere.
                const [number, ...unit] = tile.label.split(' ');
                return (
                  <li key={tile.id} className={TILE_WIDTH}>
                    <Link href={tile.href} className="flex items-center gap-3 rounded-xl border border-neutral-5 bg-white p-3 shadow-card-2 lg:items-start lg:rounded-3xl lg:p-5">
                      {unit.length > 0 ? <span className="text-title-28 text-primary-4 lg:text-title-64">{number}</span> : null}
                      <span className="flex min-w-0 flex-1 flex-col gap-1 lg:gap-2">
                        <span className="text-body-14 text-neutral-1 lg:text-body-28">{unit.length > 0 ? unit.join(' ') : tile.label}</span>
                        <Count>{tile.count}</Count>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}

        <Link href={viewAllHref} className={buttonVariants({ size: 'lg', className: 'max-lg:h-12' })}>{viewAllLabel}</Link>
      </PageContainer>
    </section>
  );
}
