'use client';
import { useCallback, useEffect, useId, useReducer, useState, type ReactNode } from 'react';
import useEmblaCarousel from 'embla-carousel-react';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import { cn } from '@/lib/utils/cn';
import { LG_UP } from '@/lib/utils/breakpoints';
import { CarouselDots } from './carousel-dots';
import { useDesktop } from './use-desktop';
import type { CarouselLabels } from './hero-carousel';

const NAV = 'flex size-6 items-center justify-center text-neutral-1';
/** The round arrows of `1007:3107`: 18px drawings, 1.8px thick. */
const HEADING_NAV = 'flex size-10 items-center justify-center rounded-full [&_svg]:size-4.5 [&_svg]:stroke-[2.4]';

/**
 * A product page section whose items are a row: the heading and its optional line, then the items,
 * which swipe under a finger on a phone and become a carousel with arrows and dots under it from
 * the kit's desktop breakpoint (spec #384: the makeup tones, the buyers' photos, the videos), or
 * with the arrows by the heading and no dots (spec #466: the members' testimonials). Each item sizes itself. For a row of lens cards with no controls use `SwipeRow`; for VIVIMOON TV,
 * `TvCarousel`.
 *
 * @summary A titled section of items: a swiping row on a phone, arrows and dots on desktop.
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
  /** The items, each one slide. */
  children: ReactNode;
}) {
  const titleId = useId();
  const desktop = useDesktop();
  // A carousel from the kit's desktop breakpoint; below it the row scrolls natively under a finger.
  const [ref, embla] = useEmblaCarousel({ align: 'start', containScroll: 'trimSnaps', active: false, breakpoints: { [LG_UP]: { active: true } } });
  const [selected, setSelected] = useState(0);
  const [, remeasured] = useReducer((n: number) => n + 1, 0);
  // Read at render: `embla` arrives as state once it has measured, and each event below re-renders.
  const snaps = embla?.scrollSnapList() ?? [];

  const onSelect = useCallback(() => {
    if (embla) setSelected(embla.selectedScrollSnap());
  }, [embla]);

  useEffect(() => {
    if (!embla) return;
    // A re-measure (the window crossing the breakpoint) can change the snaps but not the selection.
    const onReInit = () => {
      onSelect();
      remeasured();
    };
    embla.on('select', onSelect).on('reInit', onReInit);
    return () => {
      embla.off('select', onSelect).off('reInit', onReInit);
    };
  }, [embla, onSelect]);

  const byHeading = arrows === 'heading';
  // The section's title rides along: a page with several carousels would otherwise announce a run of identical arrows.
  const previous = { type: 'button', 'aria-label': `${labels.previous}: ${title}`, onClick: () => embla?.scrollPrev() } as const;
  const next = { type: 'button', 'aria-label': `${labels.next}: ${title}`, onClick: () => embla?.scrollNext() } as const;

  return (
    <section aria-labelledby={titleId} className={cn('flex flex-col gap-4 lg:gap-10', byHeading && 'lg:gap-7', className)}>
      <div className={cn('flex flex-col gap-1 lg:gap-2', byHeading && 'lg:flex-row lg:items-center lg:justify-between')}>
        <h2 id={titleId} className={cn('text-neutral-1', byHeading ? 'text-title-24 lg:text-title-28' : 'text-title-20 lg:text-title-48')}>{title}</h2>
        {subtitle ? <p className="text-body-14 text-neutral-2 lg:text-body-20">{subtitle}</p> : null}
        {byHeading && snaps.length > 1 ? (
          <div className="flex gap-2.5 max-lg:hidden">
            {/* The frame's `color/line` #E6DED5 and `color/ink` #111 have no token. */}
            <button {...previous} className={cn(HEADING_NAV, 'border border-[#e6ded5] bg-white text-[#111]')}><ChevronLeft /></button>
            <button {...next} className={cn(HEADING_NAV, 'bg-[#111] text-white')}><ChevronRight /></button>
          </div>
        ) : null}
      </div>

      {/* Bleeds to the page's edges as `PageContainer`'s gutter; the vertical padding keeps the cards' shadows inside the clip. */}
      {/* Below desktop the row scrolls natively: focusable so the keyboard can scroll it when its items hold no link or button (photos, tone chips). */}
      <div ref={ref} tabIndex={desktop ? undefined : 0} className={cn('-mx-4 -my-3 snap-x scroll-px-4 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:-mx-10 md:scroll-px-10 md:px-10 lg:mx-0 lg:overflow-clip lg:px-0', byHeading && 'lg:-mx-2 lg:-my-6 lg:px-2 lg:py-6')}>
        <div className={cn('flex', rowClassName)}>{children}</div>
      </div>

      {!byHeading && snaps.length > 1 ? (
        <div className="flex items-center justify-center gap-3 max-lg:hidden">
          <button {...previous} className={NAV}>
            <ChevronLeft className="size-6" />
          </button>
          <CarouselDots
            count={snaps.length}
            selected={selected}
            onSelect={(i) => embla?.scrollTo(i)}
            label={`${labels.goToSlide}: ${title}`}
            tone="tv"
            className="gap-2"
          />
          <button {...next} className={NAV}>
            <ChevronRight className="size-6" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
