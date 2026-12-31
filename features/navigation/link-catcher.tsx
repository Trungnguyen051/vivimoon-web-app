'use client';
// After a Next upgrade, take `LinkCatcher` out of the locale layout and run the `#623` steps (`ONLY`, docs/agents/checks.md): green means delete it, and its rule in `eslint.config.mjs`.
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { isPlainClick } from '@/lib/utils/plain-click';

/**
 * Opens a link of ours whose tap React did not hear (#623). While the browser takes its picture of the old page for the fade
 * (`PageTransition`), React 19.3 has its events switched off, so a `Link` tapped then does nothing and the browser loads the whole page.
 * In Safari that load also breaks off the read of the page tapped before, and Next then loads that one instead.
 * A tap that was heard comes here already prevented. Once, in the locale layout; it draws nothing.
 *
 * @summary The locale layout's listener that keeps a quick second tap on a link from loading the whole page.
 */
export function LinkCatcher() {
  const router = useRouter();
  useEffect(() => {
    let isSecondTry = false;
    // On the window, which hears a tap after React's own listener on the document.
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
      if (!link || e.defaultPrevented || !isPlainClick(e) || link.target || link.origin !== window.location.origin) return;
      e.preventDefault();
      const { href } = link;
      if (isSecondTry) return router.push(href);
      // The browser draws no frame until it has its picture and React hears again. Tapped anew, the link does all it does (closes its menu).
      requestAnimationFrame(() => {
        isSecondTry = true;
        // It may have left with its page by then, or lead elsewhere.
        if (link.isConnected && link.href === href) link.click();
        else router.push(href);
        isSecondTry = false;
      });
    };
    window.addEventListener('click', onClick);
    return () => window.removeEventListener('click', onClick);
  }, [router]);
  return null;
}
