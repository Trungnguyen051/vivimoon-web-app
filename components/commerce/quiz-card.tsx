'use client';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { useRouter } from 'next/navigation';
import { XClose } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { QuizQuestion, TileFilter } from '@/lib/api/schemas/discovery';
import { filtersHref, setFilters } from '@/lib/products/listing-url';
import { showQuizCard } from '@/lib/products/plp-card';
import { cn } from '@/lib/utils/cn';
import { fill } from '@/lib/i18n/fill';
import { useSetParams } from './use-set-params';

/** Present once the quiz was answered or its card closed: both last for the visit (spec #365). */
const DONE_KEY = 'vivimoon:quiz-done';
const listeners = new Set<() => void>();

function readDone() {
  try { return sessionStorage.getItem(DONE_KEY) !== null; } catch { return false; }
}

/** The quiz was answered or closed: its card on the list stays out for the rest of the visit. */
export function markQuizDone() {
  try { sessionStorage.setItem(DONE_KEY, '1'); } catch { /* storage blocked: the card simply comes back next page */ }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
};

/** Whether the quiz was answered or closed this visit. The server cannot see session storage and says no. */
const useQuizDone = () => useSyncExternalStore(subscribe, readDone, () => false);

/** The drawn wash behind both looks (Figma `1094:5700`, `1098:71327`). */
const WASH = 'bg-[radial-gradient(130%_170%_at_33%_-50%,#554434_0%,#5e4335_46%,#7c6142_73%,#997e4f_100%)]';

/** The cards stacked behind the question, one per question still to come: `QUIZ_LENGTH` - 1 at most, one tilt each, as each look draws them. */
const BACK_CARDS = {
  section: ['rotate-3 opacity-80 lg:rotate-5 lg:opacity-100', '-rotate-3 opacity-60 lg:-rotate-4 lg:opacity-50'],
  grid: ['rotate-3 opacity-80', '-rotate-3 opacity-60'],
} as const;

type Look = 'section' | 'grid';

/**
 * "Chưa chọn được lens?": three questions answered on one card, each answer a set of the Listing's
 * filters (spec #365, ADR 0036). It holds the step and the answers so far; the third answer opens the
 * product list with every collected filter on, unless `onDone` takes them (the list writes them in
 * place). Two looks: the section on Products Home and the Knowledge list (desktop `1094:5700`, mobile
 * in `1122:169`) and the grid card in the product list (desktop `1098:71327`, mobile in `1253:43357`).
 * For the card's place and hide rule in the list use `ListingQuizCard`.
 *
 * @summary The three-question quiz whose answers become filters on the product list.
 */
export function QuizCard({
  look, questions, locale, labels, onDone, onClose,
}: {
  look: Look;
  /** The quiz read's questions, in order. */
  questions: QuizQuestion[];
  locale: Locale;
  labels: Dictionary['quiz'];
  /** Takes the collected filters after the last answer; without it the product list opens with them on. */
  onDone?: (filters: TileFilter[]) => void;
  /** Draws the X, which removes the card. */
  onClose?: () => void;
}) {
  const router = useRouter();
  const [answers, setAnswers] = useState<TileFilter[][]>([]);
  const step = answers.length;
  const question = questions[Math.min(step, questions.length - 1)];
  const titleId = useId();
  const promptId = useId();
  const stepRef = useRef<HTMLDivElement>(null);

  // A shopper who answered is moved to the next question, not left on a button that is gone.
  useEffect(() => {
    if (step > 0) stepRef.current?.focus();
  }, [step]);

  function answer(filters: TileFilter[]) {
    const collected = [...answers, filters];
    if (collected.length < questions.length) {
      setAnswers(collected);
      return;
    }
    markQuizDone();
    const all = collected.flat();
    if (onDone) onDone(all);
    else router.push(filtersHref(locale, all));
  }

  const section = look === 'section';
  const twoColumns = question.options.length > 2;
  const count = { count: questions.length };
  const intro = { mobile: fill(labels.intro.mobile, count), desktop: fill(section ? labels.intro.section : labels.intro.card, count) };

  const stack = (
    <div className={cn('relative w-full max-w-70', section && 'lg:max-w-none')}>
      {/* The frames drop the top card of the pile first: the last ones stay to the end. */}
      {BACK_CARDS[look].slice(BACK_CARDS[look].length - (questions.length - 1 - step)).map((tilt) => (
        <div key={tilt} aria-hidden className={cn('absolute inset-0 bg-white', section ? 'rounded-3xl lg:rounded-[40px]' : 'rounded-3xl', tilt)} />
      ))}
      <div
        ref={stepRef}
        tabIndex={-1}
        role="group"
        aria-labelledby={promptId}
        className={cn(
          'relative flex flex-col gap-3 rounded-3xl border border-neutral-4 bg-white p-5 outline-none',
          section && 'lg:gap-4 lg:rounded-[40px] lg:border-[#d2c4a8] lg:p-10 lg:shadow-card-1',
        )}
      >
        <p className={cn('text-title-32 text-primary-4', section && 'lg:text-title-48')}>{String(step + 1).padStart(2, '0')}</p>
        <p id={promptId} className={cn('text-body-16 text-neutral-1', section && 'lg:text-body-20')}>{question.prompt[locale]}</p>
        <div className={cn('grid gap-2', twoColumns ? 'grid-cols-2' : 'grid-cols-1')}>
          {question.options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => answer(option.filters)}
              className={cn(
                'flex items-center gap-1 rounded-lg border border-neutral-4 p-3 text-left text-neutral-1 outline-none focus-visible:ring-3 focus-visible:ring-ring/50',
                // The frames write the first question's options smaller, on the card and on a phone.
                step === 0 ? 'text-body-14' : 'text-body-16',
                section && 'lg:text-body-16',
              )}
            >
              {option.label[locale]}
              {section
                ? option.swatches?.map((colour) => (
                  <span key={colour} aria-hidden className="size-4 shrink-0 rounded-full border border-black/10" style={{ backgroundColor: colour }} />
                ))
                : null}
            </button>
          ))}
        </div>
      </div>
    </div>
  );

  const introText = (
    <p className={cn('text-body-14 text-neutral-4', section && 'lg:text-body-20')}>
      <span className="lg:hidden">{intro.mobile}</span>
      <span className="max-lg:hidden">{intro.desktop}</span>
    </p>
  );

  if (section) {
    return (
      <section aria-labelledby={titleId} className={cn(WASH, 'flex flex-col items-center gap-6 px-6 py-10 lg:flex-row lg:justify-between lg:gap-0 lg:px-10 lg:py-20')}>
        <div className="flex flex-col gap-2 text-center lg:w-138 lg:shrink-0 lg:gap-5 lg:text-left">
          <div className="flex flex-col gap-2">
            <p className="text-body-18 text-primary-3 max-lg:hidden">{labels.eyebrow}</p>
            <h2 id={titleId} className="text-title-28 text-white lg:text-title-48">{labels.title}</h2>
          </div>
          {introText}
        </div>
        <div className="flex justify-center lg:flex-1 lg:px-20">{stack}</div>
      </section>
    );
  }

  return (
    <section aria-labelledby={titleId} className={cn(WASH, 'flex h-full flex-col items-center justify-center gap-6 rounded-2xl px-4 py-6 lg:gap-6 lg:rounded-3xl lg:p-6')}>
      <div className="flex w-full flex-col gap-2 lg:gap-3">
        <div className="flex items-start gap-3">
          <h2 id={titleId} className="flex-1 text-title-20 text-white lg:text-title-28">{labels.title}</h2>
          {onClose ? (
            <button type="button" aria-label={labels.close} onClick={onClose} className="shrink-0 rounded-sm text-white outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
              <XClose className="size-6" aria-hidden />
            </button>
          ) : null}
        </div>
        {introText}
      </div>
      {stack}
    </section>
  );
}

/**
 * The quiz card in its slot in the product list's grid (spec #365): the fourth tile on desktop, a full
 * row after the first four lenses on a phone (the grid packs densely below `lg`). Its hide rule is
 * `showQuizCard`; the third answer replaces the filters on, in place, and the X closes it for the visit.
 *
 * @summary The product list's quiz tile, which writes its answers to the list's address.
 */
export function ListingQuizCard({
  questions, locale, labels, total,
}: {
  questions: QuizQuestion[];
  locale: Locale;
  labels: Dictionary['quiz'];
  /** How many lenses the list holds: under six, the card stays out. */
  total: number;
}) {
  const { listing, navigate } = useSetParams();
  const done = useQuizDone();
  if (!showQuizCard(listing, total, done)) return null;
  return (
    <div className="max-lg:col-span-2">
      <QuizCard
        look="grid"
        questions={questions}
        locale={locale}
        labels={labels}
        onClose={markQuizDone}
        onDone={(filters) => navigate(setFilters(listing.params, filters))}
      />
    </div>
  );
}
