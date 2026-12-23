'use client';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * A row of cards that scrolls sideways under a finger, with no scrollbar. `progress` adds the
 * drawn bar under it on a phone (Figma `1157:42065`): a dark thumb as wide as the share of the row
 * in view, sliding as the row scrolls. For a row with arrows and dots use `HeroCarousel` or
 * `TvCarousel`; for a grid that never scrolls, a plain grid.
 *
 * @summary A sideways-scrolling row of cards, with an optional progress bar on a phone.
 */
export function SwipeRow({
  children, className, progress = false, label,
}: {
  children: ReactNode;
  /** Classes for the scrolling row itself: its gap, and from which width it stops scrolling. */
  className?: string;
  /** Show the progress bar under the row below the kit's desktop breakpoint. */
  progress?: boolean;
  /** Names the row and lets the keyboard scroll it. Pass it when the cards hold no link or button, which would do that. */
  label?: string;
}) {
  const row = useRef<HTMLDivElement>(null);
  const [thumb, setThumb] = useState({ width: 1, left: 0 });

  useEffect(() => {
    const el = row.current;
    if (!el || !progress) return;
    const measure = () => setThumb({ width: el.clientWidth / el.scrollWidth, left: el.scrollLeft / el.scrollWidth });
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    window.addEventListener('resize', measure);
    return () => {
      el.removeEventListener('scroll', measure);
      window.removeEventListener('resize', measure);
    };
  }, [progress]);

  return (
    <div className="flex w-full flex-col items-center gap-8">
      <div ref={row} {...(label && { role: 'group', 'aria-label': label, tabIndex: 0 })} className={cn('-mx-4 flex w-[calc(100%+2rem)] snap-x scroll-px-4 overflow-x-auto px-4 [scrollbar-width:none] md:-mx-10 md:w-[calc(100%+5rem)] md:scroll-px-10 md:px-10', className)}>
        {children}
      </div>
      {progress ? (
        <div aria-hidden className="relative h-1.5 w-30 overflow-hidden rounded-full bg-neutral-5 lg:hidden">
          <div className="absolute inset-y-0 rounded-full bg-neutral-1" style={{ width: `${thumb.width * 100}%`, left: `${thumb.left * 100}%` }} />
        </div>
      ) : null}
    </div>
  );
}
