'use client';
import { useId, type ReactNode } from 'react';
import { Carousel, CarouselContent, CarouselNext, CarouselPrevious, useCarousel } from '@/components/ui/carousel';
import { cn } from '@/lib/utils/cn';
import { LG_UP } from '@/lib/utils/breakpoints';
import { CarouselDots } from './carousel-dots';
import { useDesktop } from './use-desktop';
import type { CarouselLabels } from '@/lib/i18n/carousel-labels';

/** Embla's options for a row that ends: a carousel from the kit's desktop breakpoint; below it the row scrolls natively under a finger. */
export const DESKTOP_CAROUSEL = { align: 'start', containScroll: 'trimSnaps', active: false, breakpoints: { [LG_UP]: { active: true } } } as const;

const NAV = 'size-6 text-neutral-1 [&_svg]:size-6';
/** The round arrows of `1007:3107`: 18px drawings, 1.8px thick. */
const HEADING_NAV = 'size-10 rounded-full [&_svg]:size-4.5 [&_svg]:stroke-[1.8]';

/**
 * The arrows with the dots between them, under the row of a `Carousel` (`1097:30402`, `1094:5897`). A row that fits, and a phone's, has
 * none. For the dots alone use `CarouselDots`.
 *
 * @summary Arrows and dots under a carousel's row.
 */
export function RowControls({ labels }: { labels: CarouselLabels }) {
  const { count, selected, scrollTo } = useCarousel();
  if (count < 2) return null;
  return (
    <div className="flex items-center justify-center gap-3">
      <CarouselPrevious aria-label={labels.previous} className={NAV} />
      <CarouselDots count={count} selected={selected} onSelect={scrollTo} label={labels.goToSlide} tone="tv" className="gap-2" />
      <CarouselNext aria-label={labels.next} className={NAV} />
    </div>
  );
}

function HeadingArrows({ labels }: { labels: CarouselLabels }) {
  if (useCarousel().count < 2) return null;
  return (
    <div className="flex gap-2.5">
      {/* The frame's `color/line` #E6DED5 and `color/ink` #111 have no token. */}
      <CarouselPrevious aria-label={labels.previous} className={cn(HEADING_NAV, 'border border-[#e6ded5] bg-white text-[#111]')} />
      <CarouselNext aria-label={labels.next} className={cn(HEADING_NAV, 'bg-[#111] text-white')} />
    </div>
  );
}

/**
 * A titled section whose items are a row: the heading and its optional line, then the items, which
 * swipe under a finger on a phone. From the kit's desktop breakpoint it is a carousel, with arrows
 * and dots under it (spec #384: the makeup tones, the buyers' photos, the videos) or with the arrows
 * by the heading and no dots (spec #466: the members' testimonials). Each item sizes itself. For a
 * row of lens cards with no controls use `SwipeRow`; for VIVIMOON TV, `TvCarousel`.
 *
 * @summary A titled section of items: a swiping row on a phone, a carousel with arrows on desktop.
 */
export function SectionCarousel({
  title, subtitle, labels, arrows = 'under', className, rowClassName, children,
}: {
  title: string;
  subtitle?: string;
  labels: CarouselLabels;
  /** On desktop: arrows and dots under the row, as the product page has them (`1097:30402`), or two round arrows by a smaller heading (`1007:3105`). */
  arrows?: 'under' | 'heading';
  /** Classes for the section: its band and padding. */
  className?: string;
  /** Classes for the row of items: its gap. */
  rowClassName?: string;
  /** The items, each a `CarouselItem`. */
  children: ReactNode;
}) {
  const titleId = useId();
  const desktop = useDesktop();
  const byHeading = arrows === 'heading';
  // The section's title rides along: a page with several carousels would otherwise announce a run of identical arrows.
  const titledLabels = { ...labels, previous: `${labels.previous}: ${title}`, next: `${labels.next}: ${title}`, goToSlide: `${labels.goToSlide}: ${title}` };

  return (
    <Carousel opts={DESKTOP_CAROUSEL} labels={labels} aria-labelledby={titleId} className={cn('flex flex-col gap-4 lg:gap-10', byHeading && 'lg:gap-7', className)}>
      <div className={cn('flex flex-col gap-1 lg:gap-2', byHeading && 'lg:flex-row lg:items-center lg:justify-between')}>
        <h2 id={titleId} className={cn('text-neutral-1', byHeading ? 'text-title-24 lg:text-title-28' : 'text-title-20 lg:text-title-48')}>{title}</h2>
        {subtitle ? <p className="text-body-14 text-neutral-2 lg:text-body-20">{subtitle}</p> : null}
        {byHeading ? <HeadingArrows labels={titledLabels} /> : null}
      </div>

      {/* Bleeds to the page's edges as `PageContainer`'s gutter; the vertical padding keeps the cards' shadows inside the clip. */}
      {/* Below desktop the row scrolls natively: focusable so the keyboard can scroll it when its items hold no link or button (photos, tone chips). */}
      <CarouselContent
        tabIndex={desktop ? undefined : 0}
        className={cn('-mx-4 -my-3 snap-x scroll-px-4 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:-mx-10 md:scroll-px-10 md:px-10 lg:mx-0 lg:overflow-clip lg:px-0', byHeading && 'lg:-mx-2 lg:-my-6 lg:px-2 lg:py-6')}
        rowClassName={rowClassName}
      >
        {children}
      </CarouselContent>

      {byHeading ? null : <RowControls labels={titledLabels} />}
    </Carousel>
  );
}
