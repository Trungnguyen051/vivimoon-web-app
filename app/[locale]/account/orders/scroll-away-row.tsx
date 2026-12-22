'use client';
import { useEffect, useRef } from 'react';

/** Scroll this small is a resting finger, not a change of direction. */
const SLACK = 4;

/**
 * The phone's sticky row under the site header, which leaves with the header while the page scrolls down and comes back with it on the
 * way up (note 1355:26380; the owner chose this over an always-stuck row, spec #425 round 2). It only marks the page; the slide, what
 * holds both in place (keyboard focus, an open menu or search) and the desktop opt-out are in `app/globals.css`. Order history only:
 * it must follow a sibling, whose bottom edge says when the row's own place has left the screen.
 *
 * @summary A phone-only sticky row that hides and returns together with the site header.
 */
export function ScrollAwayRow({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    const row = ref.current!;
    let last = window.scrollY;
    const onScroll = () => {
      // Clamped, so the bounce at either end of a phone's scroll does not read as turning round.
      const y = Math.max(0, Math.min(window.scrollY, root.scrollHeight - window.innerHeight));
      if (Math.abs(y - last) < SLACK) return;
      // Not while the row's own place in the page is on screen, or leaving would show a hole there.
      const past = row.previousElementSibling!.getBoundingClientRect().bottom <= -row.offsetHeight;
      if (y < last) delete root.dataset.scrolledAway;
      else if (past) {
        const header = document.querySelector<HTMLElement>('[data-site-header]')?.offsetHeight ?? 0;
        // Both travel this far, so they move as one block.
        root.style.setProperty('--scrolled-away', `${header + row.offsetHeight}px`);
        root.dataset.scrolledAway = '';
      }
      last = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      delete root.dataset.scrolledAway;
      root.style.removeProperty('--scrolled-away');
    };
  }, []);

  // Full bleed on a phone, so no card shows beside the stuck row.
  return (
    <div ref={ref} data-scroll-away className="max-lg:sticky max-lg:top-(--site-header-height) max-lg:z-30 max-lg:-mx-4 max-lg:bg-white max-lg:px-4">
      {children}
    </div>
  );
}
