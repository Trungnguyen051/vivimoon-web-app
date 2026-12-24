'use client';
import { useEffect, useId, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { answerConsent, reopenConsent, useConsentQuestion } from '@/lib/analytics/consent';
import { policyPath } from '@/lib/support/policy-path';
import { Button } from '@/components/ui/button';
import { showsSiteChrome } from './site-chrome';

/**
 * The question whether visits may be measured (#552), until it is answered; nothing without a measurement ID. No frame draws it:
 * it is the toast's white card with two of the kit's buttons, alike so that neither answer is pushed. It is no pop-up: the page
 * stays usable, and there is no X, as closing is not an answer.
 *
 * Mounted once, by the locale layout, as the body's first child, so a keyboard meets it first; `order-last` draws it at the end.
 * There it is `sticky`: it stands over the page's end while the page scrolls and has its own room under the footer. It
 * stays above a bar fixed to the bottom (`--action-bar-height`, `--buy-bar-height`). Home, where it would cover a picture's title
 * and button, shows it only when the shopper opens it from the footer.
 *
 * For a message that needs no answer use `showToast`; for a choice that must stop the page use `AlertDialog`.
 *
 * @summary The card that asks once whether visits may be measured; the footer's `ConsentLink` opens it again.
 */
export function ConsentBar({ locale, dict, privacyLabel }: { locale: Locale; dict: Dictionary['consent']; privacyLabel: string }) {
  const { asking, reopened } = useConsentQuestion();
  const onHome = !showsSiteChrome(usePathname() ?? '');
  const bar = useRef<HTMLElement>(null);
  const question = useId();
  // Only the shopper's own press moves the focus here, never a page that opens.
  useEffect(() => { if (reopened) bar.current?.focus({ preventScroll: true }); }, [reopened]);
  if (!process.env.NEXT_PUBLIC_GA_ID || !asking || (onHome && !reopened)) return null;
  return (
    <section
      ref={bar}
      tabIndex={-1}
      data-consent-bar=""
      aria-label={dict.label}
      aria-describedby={question}
      className="sticky bottom-[calc(1rem+var(--action-bar-height,var(--buy-bar-height,env(safe-area-inset-bottom))))] z-30 order-last m-4 flex flex-col gap-3 rounded-2xl border bg-white p-4 text-body-14 text-neutral-1 shadow-card-1 transition-[opacity,translate] duration-base ease-out outline-none [view-transition-name:consent-bar] focus-visible:ring-3 focus-visible:ring-ring/50 lg:bottom-[calc(1rem+var(--action-bar-height,0px))] lg:mx-10 lg:w-90 lg:gap-4 lg:self-start lg:p-6 lg:text-body-16 starting:translate-y-3 starting:opacity-0"
    >
      <p>
        <span id={question}>{dict.question}</span>{' '}
        <Link href={policyPath(locale, 'privacy')} className="whitespace-nowrap underline">{privacyLabel}</Link>
      </p>
      <div className="flex gap-3">
        <Button variant="outline" tone="black" className="flex-1 max-lg:tap-44" onClick={() => answerConsent('denied')}>{dict.decline}</Button>
        <Button variant="outline" tone="black" className="flex-1 max-lg:tap-44" onClick={() => answerConsent('granted')}>{dict.agree}</Button>
      </div>
    </section>
  );
}

/**
 * The footer's way back to the question, for a shopper who may want another answer. The footer draws it only with a measurement ID.
 *
 * @summary The footer's text button that opens the `ConsentBar` again.
 */
export function ConsentLink({ children }: { children: string }) {
  return <button type="button" onClick={(event) => reopenConsent(event.currentTarget)}>{children}</button>;
}
