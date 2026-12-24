'use client';
import { useEffect, useLayoutEffect } from 'react';

/** The page on screen, or the one on its way, comes from a tap: not the first page of a visit, nor one after Back or Forward. */
let isTapped = false;
/** The address of the visit's first page, until the shopper taps on another one. */
let firstPage: string | undefined;
/** The visit's first page still stands as it opened: no tap yet, no Back. */
let isOpening = true;

/**
 * Notes the shopper's taps and Backs for `Arrive`. Once, in the locale layout: the tap comes before the page that arrives is there.
 * Renders nothing.
 *
 * @summary The locale layout's listener behind `Arrive`; a page uses `Arrive` alone.
 */
export function ArrivalWatch() {
  useEffect(() => {
    // Not after a change of language, which draws this layout anew.
    if (!isTapped) firstPage = window.location.href;
    const onClick = () => {
      isOpening = false;
      isTapped = true;
      if (window.location.href !== firstPage) firstPage = undefined;
    };
    const onBack = () => { isOpening = isTapped = false; };
    window.addEventListener('click', onClick, true);
    window.addEventListener('popstate', onBack, true);
    return () => {
      window.removeEventListener('click', onClick, true);
      window.removeEventListener('popstate', onBack, true);
    };
  }, []);
  return null;
}

const isInView = (box: DOMRect) => box.width > 0 && box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;

/** Whether `element` stands in the first view of the visit's first page, where nothing may wait for a script (`FadeImage`). */
export const isFirstView = (element: Element) => isOpening && isInView(element.getBoundingClientRect());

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
 * `data-arrive` marks a part that rises whole; `data-arrive="each"` a grid whose cards do (`ProductGrid` has it). The parts rise one
 * shortly after the other, by their place, and so do the cards, both from the start. Not on a Base UI panel, which stops its own animation as it mounts: mark what is in it. The page itself stays in `PageTransition`, and the arrival plays inside its fade.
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
export function Arrive() {
  useLayoutEffect(() => {
    // A tap on the outline of a visit's first page opened nothing.
    if (!isTapped || window.location.href === firstPage) return;
    // After Next has scrolled to the new page's top, later in this same commit, and before the first paint.
    queueMicrotask(() => {
      rise(document.querySelectorAll('[data-arrive="true"]'));
      rise(document.querySelectorAll('[data-arrive="each"] > *'));
    });
  }, []);
  return null;
}
