'use client';
import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { ChevronLeft, Clock, SearchMd, XClose } from '@untitledui/icons';
import { ArticleRow } from '@/components/commerce/article-row';
import { KeywordRow } from '@/components/commerce/keyword-row';
import { LensRow } from '@/components/commerce/lens-row';
import type { PanelLinkProps } from '@/components/commerce/panel-link';
import { PopularKeywordChip } from '@/components/commerce/popular-keyword-chip';
import { SearchField } from '@/components/commerce/search-field';
import { Button } from '@/components/ui/button';
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { readRecentSearches, writeRecentSearches } from '@/features/recent-searches/recent-searches';
import { countAgain } from '@/features/recent-searches/remember-search';
import { apiRequest } from '@/lib/api/client';
import { SEARCH_SUGGEST_MIN, type SearchOpening, type SearchSuggestions } from '@/lib/api/schemas/search';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill, fillCount } from '@/lib/i18n/fill';
import { searchHref, searchPath } from '@/lib/search/search-url';
import { LG_UP } from '@/lib/utils/breakpoints';
import { cn } from '@/lib/utils/cn';

/** A block's heading before typing: Body 16 on a phone, 18 on desktop. */
const HEADING = 'text-body-16 text-neutral-1 lg:text-body-18';

/** Lists a phone cuts short: three best-sellers and keywords, two suggested lenses and Articles (`1350:23624`, note `1350:23863`). */
const FIRST_3_ON_PHONE = 'max-lg:[&>:nth-child(n+4)]:hidden';
const FIRST_2_ON_PHONE = 'max-lg:[&>:nth-child(n+3)]:hidden';

/** How long typing has to stop before the panel asks for suggestions, in ms (note `1350:23863`). */
const SUGGEST_AFTER = 300;

/** What a link to a Search does besides: the same as Enter on its words. */
type SearchLink = (words: string) => PanelLinkProps;

/** Keeps the cursor in the field, and a phone's keyboard up, while a control under it is pressed. */
const keepCursor = (e: { preventDefault: () => void }) => e.preventDefault();

/**
 * What the panel shows before anything is typed: this device's recent searches, the popular keywords and the best-selling
 * lenses. It mounts as the panel opens, only in the browser, so it reads the device's list as it renders.
 */
function OpeningContent({ opening, locale, dict, link, searchLink }: {
  opening: SearchOpening;
  locale: Locale;
  dict: Dictionary;
  link: PanelLinkProps;
  searchLink: SearchLink;
}) {
  const t = dict.search.panel;
  const [recent, setRecent] = useState(readRecentSearches);
  const saveRecent = (next: string[]) => {
    writeRecentSearches(next);
    setRecent(next);
  };

  return (
    <div
      onMouseDown={keepCursor}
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
                    {...searchLink(words)}
                    href={searchHref(locale, words)}
                    prefetch={false}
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
                <li key={keyword} className="flex"><PopularKeywordChip keyword={keyword} locale={locale} {...searchLink(keyword)} /></li>
              ))}
            </ul>
          </section>
        ) : null}
      </div>
      {opening.lenses.length > 0 ? (
        <section className="flex flex-col gap-1 lg:max-w-184 lg:flex-1 lg:gap-3">
          <h2 className={HEADING}>{t.bestSellers}</h2>
          {/* Four in two columns on desktop, the first three on a phone, as each frame draws. */}
          <ul className={cn('flex flex-col gap-1 lg:flex-row lg:flex-wrap lg:gap-3', FIRST_3_ON_PHONE)}>
            {opening.lenses.map((lens) => (
              <li key={lens.id} className="lg:w-89.5 lg:max-w-full"><LensRow lens={lens} locale={locale} dict={dict} {...link} /></li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/**
 * What the panel suggests while typing: three columns on desktop (`1334:33666`), stacked on a phone (`1350:23717`), where the
 * keywords have no heading and each total stands beside its own. A kind with nothing to suggest is left out whole.
 */
function Suggestions({ words, found, locale, dict, link, searchLink, onFill }: {
  /** The words these answer, coloured in the lens names. */
  words: string;
  found: SearchSuggestions;
  locale: Locale;
  dict: Dictionary;
  link: PanelLinkProps;
  searchLink: SearchLink;
  /** Puts a keyword in the field. */
  onFill: (keyword: string) => void;
}) {
  const t = dict.search.panel;
  const head = (title: string, total: number) => (
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-body-18 text-neutral-1">{title}</h2>
      <span className="text-body-14 text-neutral-3 lg:hidden">{fillCount(t.count, total, locale)}</span>
    </div>
  );

  return (
    <div
      onMouseDown={keepCursor}
      className="relative flex min-h-0 flex-col gap-4 overflow-y-auto px-4 pt-2 pb-6 lg:flex-row lg:gap-12 lg:px-10 lg:pt-7 lg:pb-8"
    >
      {found.keywords.length > 0 ? (
        <section className="flex flex-col gap-1 lg:w-80 lg:shrink-0">
          <h2 className="text-body-18 text-neutral-1 max-lg:sr-only">{t.suggestedKeywords}</h2>
          <ul className={cn('flex flex-col lg:gap-1', FIRST_3_ON_PHONE)}>
            {found.keywords.map((keyword) => (
              <li key={keyword}><KeywordRow keyword={keyword} locale={locale} dict={dict} onFill={onFill} {...searchLink(keyword)} /></li>
            ))}
          </ul>
        </section>
      ) : null}
      {found.lenses.length > 0 ? (
        <section className="flex min-w-0 flex-col gap-1 lg:max-w-118 lg:flex-1">
          {head(dict.search.tabs.lens, found.lensTotal)}
          <ul className={cn('flex flex-col gap-1', FIRST_2_ON_PHONE)}>
            {found.lenses.map((lens) => (
              <li key={lens.id}><LensRow lens={lens} locale={locale} dict={dict} words={words} {...link} /></li>
            ))}
          </ul>
        </section>
      ) : null}
      {found.articles.length > 0 ? (
        <section className="flex min-w-0 flex-col gap-1 lg:max-w-118 lg:flex-1">
          {head(dict.search.tabs.blog, found.articleTotal)}
          <ul className={cn('flex flex-col gap-1', FIRST_2_ON_PHONE)}>
            {found.articles.map((article) => (
              <li key={article.slug}><ArticleRow article={article} locale={locale} dict={dict} {...link} /></li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

/**
 * The open panel: the field's row, and under it the opening content or, from two typed characters, the suggestions. It
 * mounts as the panel opens, so each opening starts with an empty field.
 */
function PanelContent({ opening, locale, dict, link, onSearch, onPageChange }: {
  opening: SearchOpening;
  locale: Locale;
  dict: Dictionary;
  link: PanelLinkProps;
  /** Opens the results for the words. */
  onSearch: (words: string) => void;
  /** Runs when another page, or the same one with another query, lands under the open panel. */
  onPageChange: () => void;
}) {
  const t = dict.search.panel;
  // Read here and not in `SearchPanel`: Next fails the build of a static page that reads the query outside a Suspense boundary.
  const address = `${usePathname()}?${useSearchParams()}`;
  const shownAt = useRef(address);
  // Before the shopper can press anything: the page that landed has a history step of its own, and closing must not take that one back.
  useLayoutEffect(() => {
    if (shownAt.current === address) return;
    shownAt.current = address;
    onPageChange();
  }, [address, onPageChange]);
  const field = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  /** The last answer and the words it answers; `found` is null when the request failed. It stays up until the next one. */
  const [answer, setAnswer] = useState<{ words: string; found: SearchSuggestions | null } | null>(null);

  const words = text.trim();
  useEffect(() => {
    if (words.length < SEARCH_SUGGEST_MIN) return;
    const request = new AbortController();
    const timer = setTimeout(async () => {
      const result = await apiRequest<SearchSuggestions>(`/api/search/suggest?${new URLSearchParams({ q: words, locale })}`, { signal: request.signal });
      // The field holds other words by now: this answer is not for them.
      if (!request.signal.aborted) setAnswer({ words, found: result.ok ? result.data : null });
    }, SUGGEST_AFTER);
    return () => {
      clearTimeout(timer);
      request.abort();
    };
  }, [words, locale]);

  const type = (next: string) => {
    setText(next);
    if (next.trim().length < SEARCH_SUGGEST_MIN) setAnswer(null);
  };
  const searchLink: SearchLink = (to) => ({
    onNavigate: (e) => {
      e.preventDefault();
      onSearch(to);
    },
  });
  const failed = answer !== null && answer.found === null;
  const nothing = answer?.found?.keywords.length === 0 && answer.found.lenses.length === 0 && answer.found.articles.length === 0;

  return (
    <>
      <div className={cn(
        'flex shrink-0 items-center gap-2 border-neutral-5 py-3 pr-4 pl-2 max-lg:border-b lg:gap-6 lg:px-10 lg:pt-6',
        nothing ? 'lg:pb-8' : 'lg:pb-0',
      )}>
        <PopoverClose aria-label={t.back} render={<Button variant="ghost" size="icon" />} className="size-10 lg:hidden">
          <ChevronLeft aria-hidden className="size-6" />
        </PopoverClose>
        <SearchField autoFocus action={searchPath(locale)} dict={dict.search.field} value={text} onValueChange={type} inputRef={field} onSearch={onSearch} />
        <PopoverClose render={<Button variant="link" size="lg" />} className="max-lg:hidden">{dict.common.close}</PopoverClose>
      </div>
      {/* There from the start, so what it comes to say is read out. A failure shows; "nothing suggested" is only heard. */}
      <p role="status" className={failed ? 'px-4 pt-5 pb-6 text-body-16 text-neutral-2 lg:px-10 lg:pt-7 lg:pb-8' : 'sr-only'}>
        {/* Emptied while other words are asked for, so a second "nothing" is read out as well. */}
        {failed ? t.failed : nothing && answer.words === words ? t.nothing : null}
      </p>
      {answer === null ? <OpeningContent opening={opening} locale={locale} dict={dict} link={link} searchLink={searchLink} /> : null}
      {answer?.found && !nothing ? (
        <Suggestions
          words={answer.words}
          found={answer.found}
          locale={locale}
          dict={dict}
          link={link}
          searchLink={searchLink}
          onFill={(keyword) => {
            type(keyword);
            field.current?.focus();
          }}
        />
      ) : null}
    </>
  );
}

const bottomOf = (header: RefObject<HTMLElement | null>) => header.current?.getBoundingClientRect().bottom ?? 0;

/**
 * Search in the site header: the magnifier and the panel it opens (desktop `1334:33240`, phone `1350:23624`). On desktop the
 * panel slides down under the header, the page behind it dark; on a phone it covers the screen and adds one step to the
 * browser's history, so Back closes it (ADR 0031) and whatever is opened from it takes that step's place. A page that was
 * still loading and lands under it closes it too.
 * Under the field: the opening content, then from two typed characters keywords, lenses and Articles that match
 * (`1334:33654`, `1350:23703`).
 * `Header` renders it; on the results page the field alone is `SearchField`.
 *
 * @summary The header's magnifier and the search panel it opens: field, opening content, suggestions while typing.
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

  function search(words: string) {
    leave();
    countAgain(words);
    const href = searchHref(locale, words);
    const shown = new URLSearchParams(window.location.search).get('q')?.trim();
    // The results page already shows these words: only a page load saves them again and fills its field with them.
    if (window.location.pathname === searchPath(locale) && shown === words) window.location[stepped ? 'replace' : 'assign'](href);
    else router[stepped ? 'replace' : 'push'](href);
  }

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
        // Full width from its first layout: opened by touch, Base UI locks the page behind only when this box spans the screen.
        positionerClassName="w-full lg:[clip-path:inset(0_0_-2.25rem)] max-lg:fixed! max-lg:inset-0! max-lg:transform-none!"
        className="flex flex-col bg-white transition duration-slow ease-out data-ending-style:opacity-0 data-ending-style:duration-base data-ending-style:ease-in-out data-starting-style:opacity-0 max-lg:h-full lg:max-h-(--available-height) lg:w-(--anchor-width) lg:shadow-[0_12px_24px_#00000014] lg:data-ending-style:-translate-y-full lg:data-starting-style:-translate-y-full"
      >
        <PanelContent
          opening={opening}
          locale={locale}
          dict={dict}
          link={link}
          onSearch={search}
          onPageChange={() => setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
}
