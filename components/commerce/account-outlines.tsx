import type { ReactNode } from 'react';
import { AccountTitle } from '@/components/layout/account-frame';
import { Skeleton } from '@/components/ui/skeleton';
import { ORDER_TABS } from '@/lib/orders/display-status';
import { cn } from '@/lib/utils/cn';
import { WALLET_TABS } from '@/lib/vouchers/wallet';
import { LensCardOutline } from './listing-outline';

/** As many as a first view can hold: the outline does not know how many come. */
const times = (count: number, draw: (i: number) => ReactNode) => Array.from({ length: count }, (_, i) => draw(i));

/** The page's own title, already written, over its grey parts. Hidden from screen readers, who get the page's heading. */
function Titled({ title, action, children }: { title: string; action?: ReactNode; children: ReactNode }) {
  return (
    <div aria-hidden className="flex flex-col gap-4 lg:gap-6">
      <div className="flex items-end justify-between gap-6">
        <AccountTitle as="p" className="flex-1">{title}</AccountTitle>
        {action}
      </div>
      {children}
    </div>
  );
}

/** A row of tabs, as `TabLinks` sizes it. */
const Tabs = ({ count }: { count: number }) => (
  <div data-tabs className="flex h-8.25 gap-2 overflow-hidden border-b border-neutral-5 lg:h-12.5 lg:gap-8">
    {times(count, (i) => <Skeleton key={i} className="h-5 w-24 shrink-0 lg:mt-3 lg:h-6 lg:w-28" />)}
  </div>
);

/** An order's line, as `OrderItemRow` sizes it with a name of one line. */
const OrderLine = () => (
  <div className="border-b border-neutral-6 py-4">
    <div className="flex gap-4">
      <Skeleton className="size-20 shrink-0" />
      <div className="flex h-21.5 flex-1 flex-col lg:h-25">
        <Skeleton className="h-6 w-3/4 lg:h-7 lg:w-1/3" />
        <Skeleton className="mt-1.5 h-5 w-1/2 lg:h-6 lg:w-1/4" />
        <Skeleton className="mt-auto h-6 w-20 self-end lg:h-7.5 lg:w-24" />
      </div>
    </div>
  </div>
);

/**
 * Account info while it is read: the title, and the card with its five fields and its button. It draws the page as read; the edit
 * form (`?edit=birthday`) has no outline of its own.
 *
 * @summary The outline of the account info page; for one block of loading content use the kit's `Skeleton`.
 */
export function ProfileOutline({ title }: { title: string }) {
  return (
    <Titled title={title}>
      <div className="flex flex-col gap-4 rounded-2xl border border-neutral-5 bg-white p-5 lg:gap-6 lg:rounded-3xl lg:p-8">
        <div className="grid gap-4 lg:grid-cols-3 lg:gap-6">
          {times(5, (i) => (
            <div key={i} className="flex h-11.5 flex-col justify-between py-0.5 lg:h-11">
              <Skeleton className="h-4 w-24" />
              <Skeleton className="h-5 w-44" />
            </div>
          ))}
        </div>
        <Skeleton className="h-12 rounded-full lg:h-13 lg:w-34 lg:self-end" />
      </div>
    </Titled>
  );
}

/**
 * The Address Book while it is read: the title, desktop's add button and two Addresses, the first as tall as the default one.
 * A phone's bar of buttons comes with the page.
 *
 * @summary The outline of the account's Address page.
 */
export function AddressesOutline({ title }: { title: string }) {
  return (
    <Titled title={title} action={<Skeleton className="hidden h-13 w-40 rounded-full lg:block" />}>
      {times(2, (i) => (
        <div key={i} className="flex flex-col gap-3 rounded-2xl border border-neutral-5 bg-white p-3 lg:rounded-3xl lg:p-6">
          <Skeleton className={cn('h-6 w-54 lg:w-64', i === 0 ? 'lg:h-8.5' : 'lg:h-7')} />
          <Skeleton className="h-5 lg:h-6 lg:w-1/2" />
          <Skeleton className="h-8 w-14 self-end rounded-full lg:h-10 lg:w-16" />
        </div>
      ))}
    </Titled>
  );
}

/**
 * Favorites while they are read: the title and two rows of lens cards.
 *
 * @summary The outline of the Favorites page.
 */
export function FavoritesOutline({ title }: { title: string }) {
  return (
    <Titled title={title}>
      <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:gap-x-6">
        {times(6, (i) => <LensCardOutline key={i} />)}
      </div>
    </Titled>
  );
}

/**
 * The Voucher Wallet while it is read: the title, the code box, the tabs and the tickets, two a row on desktop.
 *
 * @summary The outline of the Voucher Wallet.
 */
export function VouchersOutline({ title }: { title: string }) {
  return (
    <Titled title={title}>
      <div className="flex h-17 gap-2 rounded-2xl bg-primary-1 p-3 lg:h-24 lg:gap-3 lg:rounded-3xl lg:bg-neutral-6 lg:p-6">
        <Skeleton className="flex-1" />
        <Skeleton className="w-18.5 rounded-full lg:w-32.5" />
      </div>
      <Tabs count={WALLET_TABS.length} />
      <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
        {times(8, (i) => (
          <div key={i} className="flex h-19.5 items-center gap-3 rounded-2xl border border-neutral-6 bg-white p-3 shadow-card-1 lg:h-28.5 lg:gap-4 lg:p-5">
            <Skeleton className="size-9 shrink-0 lg:size-12" />
            <div className="flex flex-1 flex-col gap-2">
              <Skeleton className="h-4 w-3/4 lg:h-6" />
              <Skeleton className="h-3 w-1/2 lg:h-4" />
            </div>
            <Skeleton className="h-8 w-17.5 rounded-full lg:h-10 lg:w-19" />
          </div>
        ))}
      </div>
    </Titled>
  );
}

/**
 * The order history while it is read: the title, the tabs and three orders of one line each.
 *
 * @summary The outline of the order history; for a single order use `OrderOutline`.
 */
export function OrdersOutline({ title }: { title: string }) {
  return (
    <Titled title={title}>
      <Tabs count={ORDER_TABS.length} />
      {times(3, (i) => (
        <div key={i} className="rounded-3xl border border-neutral-5 bg-white shadow-card-1">
          <div className="flex flex-col gap-2 border-b border-neutral-5 p-4 lg:px-6 lg:py-5">
            <Skeleton className="h-7 w-58" />
            <Skeleton className="h-5 w-48" />
          </div>
          <div className="px-4 lg:px-6"><OrderLine /></div>
          <div className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:gap-2 lg:px-6">
            <Skeleton className="h-9 w-50 lg:mr-auto" />
            <div className="flex gap-2">
              {times(2, (k) => <Skeleton key={k} className="h-11 flex-1 rounded-full lg:h-13 lg:w-39 lg:flex-none" />)}
            </div>
          </div>
        </div>
      ))}
    </Titled>
  );
}

const CARD = 'border border-neutral-5 bg-white';

/**
 * One order while its page is read. Its layout has read the order already, so the code and the date are written, and the outline
 * has the steps' card, the lines and the gifts this order has.
 *
 * @summary The outline of an order's page; for the list use `OrdersOutline`.
 */
export function OrderOutline({ heading, pill, hasSteps, lineCount, giftCount }: {
  /** `OrderHeading` as a `p`. */
  heading: ReactNode;
  /** The order's `OrderStatusPill`: only its size is drawn, as a cancel may have changed the status since. */
  pill: ReactNode;
  /** `drawsSteps` of the order: a cancelled or returned one has no card of steps. */
  hasSteps: boolean;
  lineCount: number;
  giftCount: number;
}) {
  return (
    <div aria-hidden className="flex flex-col gap-4 max-lg:pt-2 lg:gap-6">
      <Skeleton className="h-6 w-41 lg:h-7 lg:w-45" />
      <div className="flex flex-wrap items-start justify-between gap-4 lg:items-center">
        {heading}
        {/* The pill's width decides where the code breaks on a phone. */}
        <Skeleton className="flex shrink-0 rounded-full *:invisible">{pill}</Skeleton>
      </div>
      {hasSteps ? (
        <div className={cn(CARD, 'rounded-2xl p-4 lg:rounded-[20px] lg:px-8 lg:pt-5 lg:pb-8 lg:shadow-card-1')}>
          <Skeleton className="mb-3 h-6 w-44 lg:mb-5 lg:h-7.5 lg:w-52" />
          <div className="flex flex-col gap-4 lg:flex-row lg:justify-around">
            {times(4, (i) => (
              <div key={i} className="flex h-6 items-center gap-3 lg:h-18 lg:flex-col">
                <Skeleton className="size-6 rounded-full lg:size-9" />
                <Skeleton className="h-5 w-24 lg:h-6" />
              </div>
            ))}
          </div>
        </div>
      ) : null}
      <div className={cn(CARD, 'overflow-clip rounded-[20px] shadow-card-1')}>
        <div className="border-b border-neutral-6 p-4 lg:px-6"><Skeleton className="h-6 w-24 lg:h-7.5" /></div>
        <div className="p-4 lg:px-6 lg:py-5 lg:[&>:last-child]:border-b-0">{times(lineCount, (i) => <OrderLine key={i} />)}
          {/* As `CartGiftRow` sizes an order's gift. */}
          {times(giftCount, (i) => <Skeleton key={i} className="mb-4 size-11" />)}
        </div>
        <div className="flex h-41.25 flex-col justify-between bg-neutral-6 px-6 py-4 lg:h-48.25">
          {times(4, (i) => <Skeleton key={i} className="h-5 lg:h-6" />)}
        </div>
      </div>
      <div className={cn(CARD, 'rounded-2xl p-4 lg:rounded-[20px] lg:px-6 lg:pb-6 lg:shadow-card-1')}>
        <Skeleton className="mb-3 h-6 w-44 lg:mb-9.25 lg:h-7.5" />
        <div className="grid gap-3 lg:grid-cols-2 lg:gap-x-6 lg:gap-y-5">
          {times(6, (i) => <Skeleton key={i} className={cn('h-9.5 lg:h-12', i === 5 && 'lg:hidden')} />)}
        </div>
      </div>
    </div>
  );
}
