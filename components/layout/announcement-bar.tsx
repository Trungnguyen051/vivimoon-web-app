import type { Dictionary } from '@/lib/i18n/dictionaries';

/**
 * The gold bar above the header (Figma 1095:7806, 1157:42580). Desktop draws the three claims
 * divided by `·`; mobile draws only the free shipping one, at 9px, so it fits one line at 375.
 * Not a link, no close button, and not sticky: it scrolls away and the header stays.
 * For a message the shopper must act on or dismiss, use a dialog or toast instead.
 *
 * @summary The gold claims bar above the header, three claims on desktop and one on mobile.
 */
export function AnnouncementBar({ claims }: { claims: Dictionary['announcement'] }) {
  return (
    // `relative z-40`: over the strip that fills iPhone Safari's gap above the header (`body::before` in globals.css).
    <div className="relative z-40 bg-primary px-4 py-1 text-center text-[9px] leading-3 text-primary-foreground lg:py-1.5 lg:text-sm lg:leading-5">
      <p>
        {claims.freeShipping}
        <span className="hidden lg:inline">
          {' · '}
          {claims.authentic}
          {' · '}
          {claims.licensed}
        </span>
      </p>
    </div>
  );
}
