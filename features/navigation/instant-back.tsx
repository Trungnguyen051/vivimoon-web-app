'use client';
import { useEffect } from 'react';

/**
 * Back and Forward stand at the place the shopper left at once (#595). Chromium brings that place back itself, just after
 * `popstate`, and obeys the smooth scrolling of `globals.css`: the page rolled down from its top. Next turns the smooth
 * scrolling off only for its own scrolls. Renders nothing.
 */
export function InstantBack() {
  useEffect(() => {
    const { style } = document.documentElement;
    const onPopState = () => {
      style.scrollBehavior = 'auto';
      // By the second frame the place is back.
      requestAnimationFrame(() => requestAnimationFrame(() => { style.scrollBehavior = ''; }));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);
  return null;
}
