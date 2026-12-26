'use client';
import { Suspense, useEffect, useLayoutEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { isPlainClick } from '@/lib/utils/plain-click';

/** The page on screen, or the one on its way, comes from a tap: not the first page of a visit, nor one after Back or Forward. */
let isTapped = false;
/** The address of the visit's first page, until the shopper taps on another one. */
let firstPage: string | undefined;
/** A tap or a Back has come: the visit's first page no longer stands as it opened. */
let hasMoved = false;

/**
 * Notes the shopper's taps and Backs for `Arrive` and `FadeImage`. Once, in the locale layout: the tap comes before the page that arrives is there.
 * It dims a list for every link that changes the address in place (`setListAsked`), and ends the dim of all. It draws nothing.
 *
 * @summary The locale layout's listener behind `Arrive` and `FadeImage`; a page uses those alone.
 */
export function ArrivalWatch() {
  useEffect(() => {
    // Not after a change of language, which draws this layout anew.
    if (!isTapped) firstPage = window.location.href;
    const onClick = (e: MouseEvent) => {
      hasMoved = true;
      isTapped = true;
      if (window.location.href !== firstPage) firstPage = undefined;
      const link = e.target instanceof Element ? e.target.closest<HTMLAnchorElement>('a[href]') : null;
      // Any link drops the change on its way, one to the address on screen too, which lands nothing that would end the dim.
      if (link && !link.target && isPlainClick(e)) setListAsked(link.pathname === window.location.pathname && paramsOf(link) !== paramsOf(window.location));
    };
    const onBack = () => {
      hasMoved = true;
      isTapped = false;
      setListAsked(false);
    };
    // The browser's own copy of the page, as it was left: Next loads a page anew when a request fails.
    const onShow = (e: PageTransitionEvent) => { if (e.persisted) onBack(); };
    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onBack, true);
    window.addEventListener('pageshow', onShow);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onBack, true);
      window.removeEventListener('pageshow', onShow);
    };
  }, []);
  // On its own: on a page built ahead, what reads the params waits for the browser, and the taps would go unheard until then.
  return <Suspense><ListLanded /></Suspense>;
}

/** A list's params, however a typed address writes them. */
const paramsOf = ({ search }: { search: string }) => new URLSearchParams(search).toString();

/**
 * Ends the dim when an address lands, after `Arrive` has read it. It may wake after the list's controls: a change asked for by then,
 * and still on its way, keeps its dim.
 */
function ListLanded() {
  const pathname = usePathname();
  const search = useSearchParams().toString();
  const isAwake = useRef(false);
  useEffect(() => {
    // Only as it wakes: after Back the address changes before the list does, and a change asked for in between lands on the address it was asked from.
    if (isAwake.current || document.documentElement.dataset.listAsked !== window.location.href) setListAsked(false);
    isAwake.current = true;
  }, [pathname, search]);
  return null;
}

/**
 * Dims the list on screen: the shopper asked it to change (a page number, a filter, a sort). `ArrivalWatch` does it for links and ends it
 * as an address lands; who moves by the router itself says so, with `false` when that drops a change on its way and lands nothing. A link
 * that only makes the list longer says `false` in its own `onClick`, which comes after.
 */
export function setListAsked(isOnItsWay: boolean) {
  if (!isOnItsWay) {
    delete document.documentElement.dataset.listAsked;
    return;
  }
  // The same as a tap: a sort picked with the keyboard sends no click.
  hasMoved = true;
  isTapped = true;
  firstPage = undefined;
  // The address it was asked from, for a `ListLanded` that wakes later.
  document.documentElement.dataset.listAsked = window.location.href;
}

export const isInView = (box: DOMRect) => box.width > 0 && box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;

/** The visit's first page as it opened, whose first view may wait for no script (`FadeImage`). */
export const isOpening = () => !hasMoved;

function rise(parts: Iterable<Element>) {
  const inView = Array.from(parts, (part) => ({ part, box: part.getBoundingClientRect() }))
    .filter(({ box }) => isInView(box))
    // By place, not by order in the page: a grid may draw a later card first (the Listing's quiz card on a phone).
    .sort((a, b) => a.box.top - b.box.top || a.box.left - b.box.left);
  inView.forEach(({ part }, turn) => {
    if (!(part instanceof HTMLElement)) return;
    part.style.setProperty('--arrive-turn', String(turn));
    part.dataset.arriving = '';
    // Taken off at the end, or a part that a turned screen hides and shows again would rise again.
    void Promise.allSettled(part.getAnimations().map((animation) => animation.finished)).then(() => { delete part.dataset.arriving; });
  });
}

/**
 * The calm arrival (spec #585): put it once in a page, and what the page marks fades in and rises when a tap opens it. Only what is
 * in the first view, and never on the first page of a visit or after Back or Forward. It adds no box and hides nothing itself;
 * the motion is the `data-arriving` rule in `app/globals.css`, which reduced motion cuts.
 *
 * `data-arrive` marks a part that rises whole; `data-arrive="each"` a list whose cards do (`ProductGrid` has it), which also dims as one while a change of it is on its way. The parts rise one
 * shortly after the other, by their place, and so do the cards, both from the start. Not on a Base UI panel, which stops its own animation as it mounts: mark what is in it. The page itself stays in `PageTransition`, and the arrival plays inside its fade.
 *
 * A list that changes in place gives `list`: then its cards alone rise again, all of them when the list dimmed (`setListAsked`), and
 * only the new ones when it did not (a saved power put on, more rows under those there).
 *
 * @example
 * <PageTransition>
 *   <Arrive />
 *   <PageContainer>
 *     <h1 data-arrive>{title}</h1>
 *     <div data-arrive="each" className="grid">{cards}</div>
 *   </PageContainer>
 * </PageTransition>
 *
 * @summary Makes a page's marked parts fade in and rise after a tap; for the change of page itself use `PageTransition`.
 */
export function Arrive({ list }: {
  /** What tells one list of cards from the next on the same page; a change of anything else (the pictures' view) makes nothing rise. */
  list?: string;
}) {
  /** The cards of the list before; none as the page opens. */
  const standing = useRef<Element[]>(null);
  useLayoutEffect(() => {
    const cards = [...document.querySelectorAll('[data-arrive="each"] > *')];
    const before = standing.current;
    standing.current = cards;
    // Read now: the dim ends right after this.
    const isAsked = 'listAsked' in document.documentElement.dataset;
    // A tap on the outline of a visit's first page opened nothing.
    if (!isTapped || window.location.href === firstPage) return;
    // After Next has scrolled to the new page's top, later in this same commit, and before the first paint.
    queueMicrotask(() => {
      if (!before) rise(document.querySelectorAll('[data-arrive="true"]'));
      rise(before && !isAsked ? cards.filter((card) => !before.includes(card)) : cards);
    });
  }, [list]);
  return null;
}
