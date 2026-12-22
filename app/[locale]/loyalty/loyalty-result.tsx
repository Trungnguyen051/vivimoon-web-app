import type { Ref } from 'react';
import { RefreshCw04 } from '@untitledui/icons';
import type { LoyaltyLookup } from '@/lib/api/schemas/loyalty';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatDate, formatTime } from '@/lib/utils/format';
import { MemberCard } from '@/components/commerce/member-card';
import { SpendPanel } from '@/components/commerce/spend-panel';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { FieldError } from '@/components/ui/field';
import { greetingName } from '@/features/auth/step-parts';

export type LoyaltyResultDict = Pick<Dictionary, 'loyaltyLookup' | 'tiers'> & { accountMenu: Pick<Dictionary['accountMenu'], 'topTier'> };

/**
 * @summary A Loyalty Lookup's result: the greeting, when it was read and "Tải lại", the member card and the spend panel.
 *
 * `1007:3305` and `1140:12757`. "Tải lại" is blue with the icon beside the time on desktop (`1007:3306`), gold with its own
 * icon by the greeting on a phone (`1140:12783`), where the time has a line of its own.
 */
export function LoyaltyResult({ result, headingRef, reloadFailed, onReload, locale, dict }: {
  result: LoyaltyLookup;
  /** The greeting, for the page to put focus on when a looked-up result arrives. */
  headingRef: Ref<HTMLHeadingElement>;
  /** The last "Tải lại" failed: these figures are the ones from before it. */
  reloadFailed: boolean;
  onReload: () => void;
  locale: Locale;
  dict: LoyaltyResultDict;
}) {
  const t = dict.loyaltyLookup;
  return (
    <section aria-label={t.result} className="pt-8 pb-8 lg:pt-6 lg:pb-14">
      <PageContainer className="py-0 md:py-0">
        <div className="mx-auto flex max-w-[1200px] flex-col gap-4 lg:gap-6">
          <div className="grid grid-cols-[1fr_auto] items-end gap-4 lg:grid-cols-[1fr_auto_auto]">
            <div className="flex min-w-0 flex-col gap-0.5 lg:gap-1.5">
              <p className="text-body-12 text-primary-4 lg:text-body-18">{t.result}</p>
              <h2 ref={headingRef} tabIndex={-1} className="text-title-20 break-words text-neutral-1 outline-none lg:text-title-32">
                {result.name ? fill(t.greetingNamed, { name: greetingName({ ...result, name: result.name }) }) : t.greeting}
              </h2>
            </div>
            <p
              role="status"
              className="order-1 col-span-2 text-body-12 text-neutral-3 lg:order-none lg:col-span-1 lg:mb-0.5 lg:flex lg:items-center lg:gap-1.5 lg:text-body-14 lg:text-neutral-2"
            >
              <RefreshCw04 aria-hidden className="size-6 stroke-[1.5] max-lg:hidden" />
              {fill(t.updatedAt, { time: formatTime(result.updatedAt, locale, 'Asia/Ho_Chi_Minh'), date: formatDate(result.updatedAt) })}
            </p>
            {/* The phone's icon is 14px with the drawn 1.5px line. The box around the words is a finger's size. */}
            <Button
              variant="link"
              size="lg"
              onClick={onReload}
              className="relative gap-1 text-body-12 text-primary-4 after:absolute after:-inset-3 after:content-[''] lg:text-blue"
            >
              <RefreshCw04 aria-hidden className="size-3.5 stroke-[2.57] lg:hidden" />
              {t.reload}
            </Button>
            <FieldError live className="order-2 col-span-full">{reloadFailed ? t.reloadFailed : null}</FieldError>
          </div>
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:gap-6">
            <MemberCard {...result} tierName={dict.tiers[result.tier]} dict={t.card} className="lg:w-120 lg:shrink-0" />
            <SpendPanel {...result} locale={locale} dict={dict} className="lg:flex-1" />
          </div>
        </div>
      </PageContainer>
    </section>
  );
}
