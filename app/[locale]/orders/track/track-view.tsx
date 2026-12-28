import Link from 'next/link';
import { ArrowRight, SearchMd, SearchLg, Truck02, XCircle } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { PublicOrder } from '@/lib/api/schemas/orders';
import type { HistoryLine } from '@/components/commerce/history-lines';
import { RefreshAfterActions } from '@/components/commerce/cancel-order-dialog';
import { LookupAnswer } from '@/components/commerce/lookup-answer';
import { LookupHero } from '@/components/commerce/lookup-hero';
import { OrderDetailView } from '@/components/commerce/order-detail-view';
import { OrderLookupForm } from '@/components/commerce/order-lookup-form';
import { PageContainer } from '@/components/layout/page-container';
import { Empty, EmptyDescription, EmptyMedia } from '@/components/ui/empty';

/**
 * The Track Order page from its read (`1075:1297`, `1075:1384`; phone `1138:11635`, `1138:11706`): the lookup hero, then what
 * the code found (`1075:1476`, phone `1138:11786`). `order` is `undefined` before a lookup and `null` for no such code.
 */
export function TrackOrderView({ order, lines, typed, locale, dict }: {
  order: PublicOrder | null | undefined;
  lines: HistoryLine[];
  /** The code as typed, trimmed; it stays in the field. */
  typed: string;
  locale: Locale;
  dict: Dictionary;
}) {
  const t = dict.tracking;

  return (
    <div className="flex w-full flex-col">
      <LookupHero eyebrowIcon={<Truck02 />} eyebrow={t.eyebrow} title={t.title} text={t.subtitle}>
        {/* A new `key` for each address: its field starts from the code there. */}
        <OrderLookupForm key={typed} locale={locale} dict={t} defaultCode={typed || undefined} />
      </LookupHero>

      <LookupAnswer>
        {order === undefined ? (
          <Empty className="gap-3 rounded-none px-4 pt-12 pb-14 lg:gap-5 lg:px-10 lg:pt-20 lg:pb-24">
            <EmptyMedia className="mb-0 size-14 rounded-full bg-primary-1 text-primary-4 lg:size-20 lg:border lg:border-primary-2">
              <SearchMd className="size-6 lg:hidden" aria-hidden />
              <SearchLg className="size-8 max-lg:hidden" aria-hidden />
            </EmptyMedia>
            <EmptyDescription className="text-neutral-2 lg:text-body-18">{t.idle}</EmptyDescription>
          </Empty>
        ) : order === null ? (
          <Empty className="gap-2.5 rounded-none px-4 pt-10 pb-14 text-wrap lg:gap-4 lg:px-10 lg:pt-18 lg:pb-22">
            <EmptyMedia className="mb-0 size-14 rounded-full bg-red-1 text-red-2 lg:size-20">
              <XCircle className="size-6 lg:size-9" aria-hidden />
            </EmptyMedia>
            <h2 tabIndex={-1} className="text-body-18 text-neutral-1 outline-none lg:text-title-28">{t.notFoundTitle}</h2>
            <EmptyDescription className="max-w-[460px] text-neutral-2 lg:text-body-16">{t.notFoundBody}</EmptyDescription>
            <Link
              href={`/${locale}/support`}
              className="inline-flex items-center gap-1 text-body-14 text-primary-4 hover:underline underline-offset-4 lg:gap-1.5 lg:pt-2 lg:text-body-16"
            >
              {t.contactSupport}
              <ArrowRight className="size-4 lg:size-4.5" aria-hidden />
            </Link>
          </Empty>
        ) : (
          <PageContainer className="pt-6 pb-10 md:pt-6 md:pb-10 lg:pt-12 lg:pb-20">
            <RefreshAfterActions />
            <div className="mx-auto max-w-[800px]">
              <OrderDetailView place="tracking" order={order} lines={lines} locale={locale} dict={dict} />
            </div>
          </PageContainer>
        )}
      </LookupAnswer>
    </div>
  );
}
