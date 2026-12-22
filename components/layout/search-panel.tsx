'use client';
import { useEffect, useState, type RefObject } from 'react';
import Link, { type LinkProps } from 'next/link';
import { useRouter } from 'next/navigation';
import { ChevronLeft, Clock, SearchMd, XClose } from '@untitledui/icons';
import { LensRow } from '@/components/commerce/lens-row';
import { PopularKeywordChip } from '@/components/commerce/popular-keyword-chip';
import { SearchField } from '@/components/commerce/search-field';
import { Button } from '@/components/ui/button';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { readRecentSearches, writeRecentSearches } from '@/features/recent-searches/recent-searches';
import type { SearchOpening } from '@/lib/api/schemas/search';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { searchHref, searchPath } from '@/lib/search/search-url';
import { LG_UP } from '@/lib/utils/breakpoints';
import { cn } from '@/lib/utils/cn';

/** A block's heading: Body 16 on a phone, 18 on desktop. */
const HEADING = 'text-body-16 text-neutral-1 lg:text-body-18';

/**
 * What the panel shows before anything is typed: this device's recent searches, the popular keywords and the best-selling
 * lenses. It mounts as the panel opens, only in the browser, so it reads the device's list as it renders.
 */
function OpeningContent({ opening, locale, dict, link }: {
  opening: SearchOpening;
  locale: Locale;
  dict: Dictionary;
  /** What every link of the panel does besides opening its page. */
  link: Pick<LinkProps, 'replace' | 'onNavigate'>;
}) {
  const t = dict.search.panel;
  const [recent, setRecent] = useState(readRecentSearches);
  const saveRecent = (next: string[]) => {
    writeRecentSearches(next);
    setRecent(next);
  };

  return (
    <div
      // Keeps the cursor in the field, and a phone's keyboard up, while a chip is removed.
      onMouseDown={(e) => e.preventDefault()}
      className="flex min-h-0 flex-col gap-6 overflow-y-auto px-4 pt-5 pb-6 lg:flex-row lg:gap-16 lg:px-10 lg:pt-7 lg:pb-8"
    >
      <div className="flex flex-col gap-6 lg:w-140 lg:shrink-0 lg:gap-7">
        {recent.length > 0 ? (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <h2 className={HEADING}>{t.recent}</h2>
              <Button variant="link" onClick={() => saveRecent([])}>{t.clearRecent}</Button>
            </div>
            <ul className="flex flex-wrap gap-2">
              {recent.map((words) => (
                <li key={words} className="flex max-w-full rounded-full bg-neutral-6 text-neutral-3">
                  <Link
                    {...link}
                    href={searchHref(locale, words)}
                    className="flex min-w-0 items-center gap-2 rounded-l-full py-2 pr-2 pl-3.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <Clock aria-hidden className="size-4 shrink-0" />
                    <span className="truncate text-body-14 text-neutral-1">{words}</span>
                  </Link>
                  <button
                    type="button"
                    aria-label={fill(t.removeRecent, { q: words })}
                    onClick={() => saveRecent(recent.filter((other) => other !== words))}
                    className="flex shrink-0 items-center rounded-r-full pr-2.5 outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
                  >
                    <XClose aria-hidden className="size-3.5" />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ) : null}
        {opening.keywords.length > 0 ? (
          <section className="flex flex-col gap-3">
            <h2 className={HEADING}>{dict.search.popularKeywords}</h2>
            <ul className="flex flex-wrap gap-2">
              {opening.keywords.map((keyword) => (
                <li key={keyword} className="flex"><PopularKeywordChip keyword={keyword} locale={locale} {...link} /></li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      {opening.lenses.length > 0 ? (
        <section className="flex flex-col gap-1 lg:max-w-184 lg:flex-1 lg:gap-3">
          <h2 className={HEADING}>{t.bestSellers}</h2>
          {/* Four in two columns on desktop, the first three on a phone, as each frame draws. */}
          <ul className="flex flex-col gap-1 max-lg:[&>:nth-child(n+4)]:hidden lg:flex-row lg:flex-wrap lg:gap-3">
            {opening.lenses.map((lens) => (
              <li key={lens.id} className="lg:w-89.5 lg:max-w-full"><LensRow lens={lens} locale={locale} dict={dict} {...link} /></li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

const bottomOf = (header: RefObject<HTMLElement | null>) => header.current?.getBoundingClientRect().bottom ?? 0;

/**
 * Search in the site header: the magnifier and the panel it opens (desktop `1334:33240`, phone `1350:23624`). On desktop the
 * panel slides down under the header, the page behind it dark; on a phone it covers the screen and adds one step to the
 * browser's history, so Back closes it (ADR 0031) and whatever is opened from it takes that step's place.
 * `Header` renders it; on the results page the field alone is `SearchField`.
 *
 * @summary The header's magnifier and the search panel it opens: field, recent searches, popular keywords, best-sellers.
 */
export function SearchPanel({ locale, dict, opening, header, onNavigate, triggerClassName }: {
  locale: Locale;
  dict: Dictionary;
  /** Search's opening-content read, shown before anything is typed. */
  opening: SearchOpening;
  /** The site header, which the desktop panel hangs from. */
  header: RefObject<HTMLElement | null>;
  /** Runs when something is opened from the panel: a link or a Search. */
  onNavigate: () => void;
  /** The look of the magnifier, the header's for all its icons. */
  triggerClassName: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  /** Whether the open panel holds a step of the browser's history, as it does on a phone. */
  const [stepped, setStepped] = useState(false);
  // Where the header ends as the panel opens or the screen turns; the page behind is locked, so it stays put.
  const [top, setTop] = useState(0);

  useEffect(() => {
    if (!open) return;
    const wide = window.matchMedia(LG_UP);
    let givingBack = false;
    // Back, whichever button or swipe it comes from, closes the panel.
    const onBack = () => {
      if (givingBack) givingBack = false;
      else setOpen(false);
    };
    // The step is the phone's alone, so a screen turned with the panel open adds it or gives it back there and then. Given
    // back only on closing, it would cancel the header link whose press closed the panel.
    const onTurn = () => {
      setStepped(!wide.matches);
      setTop(bottomOf(header));
      if (wide.matches) {
        givingBack = true;
        window.history.back();
      } else window.history.pushState(null, '');
    };
    window.addEventListener('popstate', onBack);
    wide.addEventListener('change', onTurn);
    return () => {
      window.removeEventListener('popstate', onBack);
      wide.removeEventListener('change', onTurn);
    };
  }, [open, header]);

  function onOpenChange(next: boolean) {
    // Closed already and fading out: a second press on the back arrow must not go back once more.
    if (next === open) return;
    setOpen(next);
    if (next) {
      const step = !window.matchMedia(LG_UP).matches;
      setStepped(step);
      setTop(bottomOf(header));
      if (step) window.history.pushState(null, '');
    } else if (stepped) window.history.back();
  }

  function leave() {
    setOpen(false);
    onNavigate();
  }
  const link = { replace: stepped, onNavigate: leave };

  return (
    <Popover open={open} onOpenChange={onOpenChange} modal>
      {/* Kept in place while it is not drawn, so the menu row does not move and focus can come back to it. */}
      <PopoverTrigger aria-label={dict.common.search} className={cn(triggerClassName, open && 'lg:invisible')}>
        <SearchMd className="size-6" />
      </PopoverTrigger>
      <PopoverContent
        aria-label={dict.common.search}
        anchor={header}
        align="start"
        sideOffset={0}
        collisionAvoidance={{ side: 'none', align: 'none' }}
        backdrop={{ style: { top }, className: 'max-lg:hidden' }}
        // Cut off at the header's edge, so the panel slides out from under it; its shadow is not. On a phone it is the whole screen.
        positionerClassName="lg:[clip-path:inset(0_0_-2.25rem)] max-lg:fixed! max-lg:inset-0! max-lg:transform-none!"
        className="flex flex-col bg-white transition duration-slow ease-out data-ending-style:opacity-0 data-ending-style:duration-base data-ending-style:ease-in-out data-starting-style:opacity-0 max-lg:h-full lg:max-h-(--available-height) lg:w-(--anchor-width) lg:shadow-[0_12px_24px_#00000014] lg:data-ending-style:-translate-y-full lg:data-starting-style:-translate-y-full"
      >
        <div className="flex shrink-0 items-center gap-2 border-neutral-5 py-3 pr-4 pl-2 max-lg:border-b lg:gap-6 lg:px-10 lg:pt-6 lg:pb-0">
          <PopoverClose aria-label={dict.search.panel.back} render={<Button variant="ghost" size="icon" />} className="size-10 lg:hidden">
            <ChevronLeft aria-hidden className="size-6" />
          </PopoverClose>
          <SearchField
            autoFocus
            action={searchPath(locale)}
            dict={dict.search.field}
            onSearch={(words) => {
              leave();
              router[stepped ? 'replace' : 'push'](searchHref(locale, words));
            }}
          />
          <PopoverClose render={<Button variant="link" size="lg" />} className="max-lg:hidden">{dict.common.close}</PopoverClose>
        </div>
        <OpeningContent opening={opening} locale={locale} dict={dict} link={link} />
      </PopoverContent>
    </Popover>
  );
}
