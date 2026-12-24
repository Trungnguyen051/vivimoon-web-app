'use client';
import { useEffect, useState } from 'react';

/**
 * For a page whose title stands above its loading screen, in the layout: first in the page and first in its loading screen. Next scrolls a
 * new page to where its own part starts, below the title; this puts that start at the top of the document. It draws nothing.
 *
 * @summary Makes a page that starts below its layout's title open at the top.
 */
export function PageTop({ once = false }: {
  /** Only as the page opens: a link that changes it in place (a page number, a cleared filter) then scrolls to the page's own part. */
  once?: boolean;
}) {
  const [isOpened, setIsOpened] = useState(false);
  // Next scrolls in the commit that draws the page, so a frame later it is done.
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsOpened(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  return once && isOpened ? null : <span aria-hidden className="absolute top-0 left-0" />;
}
