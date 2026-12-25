'use client';
import { createContext, useEffect, useEffectEvent, useOptimistic, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { setListAsked } from '@/components/layout/arrive';
import { listingHref, setPage } from '@/lib/products/listing-url';
import { browserMarks, listingSize, markDesktop, marksKept, pageAtSize, type ListingMarks } from '@/lib/products/listing-marks';
import { LG_UP } from '@/lib/utils/breakpoints';
import { listingUnderWay, useSetParams } from './use-set-params';

type PressedMark = 'quizClosed' | 'filtersHidden';

/**
 * The product list's marks after the server has drawn it (ADR 0036): `ListingFrame` holds them, its button and the quiz card's X press
 * them. A press writes its mark and asks the server for the page again; the list on screen stays until the answer, which brings the
 * columns, the card and the lenses together.
 */
export function useListingMarks(drawn: ListingMarks, page: number, pageSize: number) {
  const router = useRouter();
  const { params, pathname } = useSetParams();
  const [pending, startTransition] = useTransition();
  // The mark whose control was pressed, until its answer is on screen.
  const [busy, setBusy] = useOptimistic<PressedMark | undefined>(undefined);
  // What a press changed without the server: over one drawing, until the next answer; over all of them with cookies blocked.
  const [local, setLocal] = useState<{ over: ListingMarks | 'all'; marks: ListingMarks }>();
  const shown = local && (local.over === 'all' || local.over === drawn) ? local.marks : drawn;

  function ask(mark?: PressedMark) {
    // A filter, a view or a saved power on its way: the page is counted for that list, not the one on screen.
    const asked = listingUnderWay();
    const from = asked === null ? params : new URLSearchParams(asked);
    const next = setPage(from, pageAtSize(page, pageSize, listingSize(browserMarks())));
    startTransition(() => {
      if (mark) setBusy(mark);
      if (asked !== null && !from.has('page')) {
        // It goes to page 1, whatever the size, and another navigation would drop it: the refresh waits for it.
        router.refresh();
        return;
      }
      // Drops the lists read before too, which Back would show at their old size.
      if (!pending && asked === null) router.refresh();
      // A page number on its way is dropped by a move to the address on screen, which lands nothing that would end its dim.
      if (pending && next.toString() === params.toString()) setListAsked(false);
      // The move takes the place of the refresh's answer. An ask on its way may be moving the page already, so a second one names its own.
      if (pending || asked !== null || next.toString() !== params.toString()) router.replace(listingHref(pathname, next), { scroll: false });
    });
  }

  function press(mark: PressedMark, on: boolean, write: () => void) {
    if (busy === mark) return;
    // The size needs it, and it may be another window's, or gone since the list opened.
    markDesktop(window.matchMedia(LG_UP).matches);
    write();
    // Offline, Next answers a failed request with a full page load, which ends on the browser's error page; and with cookies
    // blocked the server never learns of the press. Either way the lenses on screen stay.
    const kept = marksKept();
    if (navigator.onLine && kept) ask(mark);
    else setLocal({ over: kept ? drawn : 'all', marks: { ...shown, [mark]: on } });
  }

  // Asks again when the browser's marks would draw another list than the one the server drew.
  const sync = useEffectEvent(() => {
    markDesktop(window.matchMedia(LG_UP).matches);
    const now = browserMarks();
    const same = now.quizClosed === drawn.quizClosed && now.filtersHidden === drawn.filtersHidden && listingSize(now) === listingSize(drawn);
    if (!same && navigator.onLine) ask();
  });
  // On arrival, and when Back brings a list drawn from older marks. By value: an answer with the same marks must not ask again.
  useEffect(() => sync(), [drawn.quizClosed, drawn.filtersHidden, drawn.desktop]);
  useEffect(() => {
    const onChange = () => sync();
    const width = window.matchMedia(LG_UP);
    width.addEventListener('change', onChange);
    window.addEventListener('online', onChange);
    return () => {
      width.removeEventListener('change', onChange);
      window.removeEventListener('online', onChange);
    };
  }, []);

  return { shown, busy, press };
}

/** `ListingFrame`'s marks, for the quiz card in its grid. */
export const ListingMarksContext = createContext<ReturnType<typeof useListingMarks> | null>(null);
