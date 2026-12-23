'use client';
import type { ReactNode } from 'react';
import { SwipeRow } from '@/components/commerce/swipe-row';
import { useDesktop } from '@/components/commerce/use-desktop';

/**
 * The opening's row of pictures: swiped on a phone (`1358:28217`); on desktop still, centred and cut off at both edges of the
 * window (`1275:57094`; spec #520, Departs from Figma row 8). For a row that scrolls on desktop too use `SwipeRow`.
 *
 * @summary The About page's picture row: swiped on a phone, still on desktop.
 */
export function PictureStrip({ label, children }: { label: string; children: ReactNode }) {
  const desktop = useDesktop();
  return (
    // Named, and so in the Tab order, only where it scrolls. `clip`, not `hidden`: a hidden row still snaps, and would sit off centre.
    <SwipeRow label={desktop ? undefined : label} className="gap-2 lg:justify-center lg:gap-6 lg:overflow-clip">
      {children}
    </SwipeRow>
  );
}
