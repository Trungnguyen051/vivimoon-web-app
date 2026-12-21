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

/**
 * A product page section whose items are a row: the heading and its optional line, then the items,
 * which swipe under a finger on a phone and become a carousel with arrows and dots under it from
 * the kit's desktop breakpoint (spec #384: the makeup tones, the buyers' photos, the videos). Each
 * item sizes itself. For a row of lens cards with no controls use `SwipeRow`; for VIVIMOON TV,
 * `TvCarousel`.
 *
 * @summary A titled section of items: a swiping row on a phone, arrows and dots on desktop.
 */
export function SectionCarousel({
  title, subtitle, labels, className, rowClassName, children,
}: {
  title: string;
  subtitle?: string;
  labels: CarouselLabels;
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

  return (
    <section aria-labelledby={titleId} className={cn('flex flex-col gap-4 lg:gap-10', className)}>
      <div className="flex flex-col gap-1 lg:gap-2">
        <h2 id={titleId} className="text-title-20 text-neutral-1 lg:text-title-48">{title}</h2>
        {subtitle ? <p className="text-body-14 text-neutral-2 lg:text-body-20">{subtitle}</p> : null}
      </div>

      {/* Bleeds to the page's edges as `PageContainer`'s gutter; the vertical padding keeps the cards' shadows inside the clip. */}
      {/* Below desktop the row scrolls natively: focusable so the keyboard can scroll it when its items hold no link or button (photos, tone chips). */}
      <div ref={ref} tabIndex={desktop ? undefined : 0} className="-mx-4 -my-3 snap-x scroll-px-4 overflow-x-auto px-4 py-3 [scrollbar-width:none] md:-mx-10 md:scroll-px-10 md:px-10 lg:mx-0 lg:overflow-clip lg:px-0">
        <div className={cn('flex', rowClassName)}>{children}</div>
      </div>

      {snaps.length > 1 ? (
        <div className="flex items-center justify-center gap-3 max-lg:hidden">
          {/* The section's title rides along: a page with several carousels would otherwise announce a run of identical arrows. */}
          <button type="button" aria-label={`${labels.previous}: ${title}`} onClick={() => embla?.scrollPrev()} className={NAV}>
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
          <button type="button" aria-label={`${labels.next}: ${title}`} onClick={() => embla?.scrollNext()} className={NAV}>
            <ChevronRight className="size-6" />
          </button>
        </div>
      ) : null}
    </section>
  );
}
