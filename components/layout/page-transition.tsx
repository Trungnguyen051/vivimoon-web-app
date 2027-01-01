import { ViewTransition } from 'react';

/**
 * The page change (#310, spec #326): every page under the locale segment returns its content
 * inside this, so a change of page crossfades. The timing lives in `app/globals.css` under the
 * `page` class; the header is anchored out of the fade there too.
 * While it runs, no button or link on the page or in the header takes a touch (#655): the owner's choice, the fade stays.
 *
 * At the page level, never round a layout's children: a layout persists across navigations, so a wrapper
 * there never enters or exits, and it would silence this one. What a layout draws beside its children
 * takes a wrapper of its own (the Listing's banner). Only entering and leaving animate; an
 * update of the same page (a filter, a sort, a new search parameter, a refresh) stays still.
 *
 * The one wrapper: the mobile purchase-path shift extends it here; the card picture morph (#393)
 * rides on it as a named pair inside the page (`components/commerce/picture-morph.tsx`).
 * For what fades in and rises inside a page after a tap use `Arrive`; for another animation there its own component, not this wrapper.
 *
 * @summary Wraps a page so entering and leaving it fade with a view transition.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <ViewTransition enter="page" exit="page" default="none">
      {children}
    </ViewTransition>
  );
}
