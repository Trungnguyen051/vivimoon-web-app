import Link from 'next/link';
import { Package } from '@untitledui/icons';
import { buttonVariants } from '@/components/ui/button';
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from '@/components/ui/pagination';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AccountEmptyState, AccountTitle } from '@/components/layout/account-frame';
import type { HistoryLine } from '@/components/commerce/history-lines';
import type { Order, OrderList } from '@/lib/api/schemas/orders';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { ORDER_TABS, ordersHref, type OrderTab } from '@/lib/orders/display-status';
import { productListPath } from '@/lib/products/listing-url';
import { cn } from '@/lib/utils/cn';
import { RefreshAfterActions } from '@/components/commerce/cancel-order-dialog';
import { OrderCard, type OrderCardDict } from './order-card';

/** The words a client order card reads, picked here on the server so the whole dictionary does not cross to the browser. */
function orderCardDict({ orders, common, rx, collection, filters, cart }: Dictionary): OrderCardDict {
  const { card, display, cancel, received, buyAgain, buyAgainLeftOut } = orders;
  return {
    orders: { card, display, cancel, received, buyAgain, buyAgainLeftOut },
    common: { close: common.close },
    rx,
    collection: { card: { lines: collection.card.lines } },
    filters: { replacements: filters.replacements },
    cart: { giftLabel: cart.giftLabel },
  };
}

/** What the order history shows: the read's page of orders, each with its catalogue lines, and the tab asked for. */
export type OrdersViewProps = {
  list: Omit<OrderList, 'orders'>;
  cards: { order: Order; lines: HistoryLine[] }[];
  tab: OrderTab;
  locale: Locale;
  dict: Dictionary;
};

/**
 * The order history page below the frame (`1295:28284`, `1355:25320`; empty `1295:28099`, `1355:25254`): the title, a tab for each
 * display status with its count (each tab an address, the row scrolls sideways on a phone and sticks under the site header), the page's order cards and the kit's
 * Pagination under them. With no orders at all the tabs go and the empty state shows; a tab with none shows the same empty state.
 * It takes the server page's read as props, so a story renders it with mock data.
 *
 * Use `OrderDetailView` for a single order.
 *
 * @summary The order history: tabs as links, the order cards, pagination and the empty state.
 */
export function OrdersView({ list, cards, tab, locale, dict }: OrdersViewProps) {
  const t = dict.orders;
  const { page, pageCount, counts } = list;
  const label = (id: OrderTab) => (id === 'all' ? t.allTab : t.display[id]);
  const cardDict = orderCardDict(dict);

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <RefreshAfterActions />
      <AccountTitle>{t.title}</AccountTitle>

      {counts.all > 0 ? (
        // Figma note 1355:26380: on a phone the row sticks under the site header (`--site-header-height`) while the list scrolls.
        <Tabs value={tab} className="max-lg:sticky max-lg:top-(--site-header-height) max-lg:z-30 max-lg:bg-white">
          <TabsList aria-label={t.tabsLabel} className="w-full gap-2 overflow-x-auto border-b border-neutral-5 lg:gap-8">
            {ORDER_TABS.map((id) => (
              <TabsTrigger key={id} value={id} nativeButton={false} render={<Link href={ordersHref(locale, id)} />} className="-mb-px shrink-0">
                {fill(t.tabLabel, { label: label(id), count: counts[id] })}
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
      ) : null}

      {cards.length > 0 ? (
        <>
          <ul className="flex flex-col gap-4 lg:gap-6">
            {cards.map(({ order, lines }) => (
              <li key={order.id}><OrderCard order={order} lines={lines} locale={locale} dict={cardDict} /></li>
            ))}
          </ul>
          {pageCount > 1 ? (
            // shortcut: every page number is drawn; add the kit's ellipsis when a history runs past about seven pages.
            <Pagination aria-label={dict.collection.pagination.label}>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    render={<Link href={ordersHref(locale, tab, Math.max(1, page - 1))} />}
                    aria-label={dict.collection.pagination.previous} disabled={page === 1}
                  />
                </PaginationItem>
                {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                  <PaginationItem key={n}>
                    <PaginationLink render={<Link href={ordersHref(locale, tab, n)} />} isActive={n === page}>{n}</PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    render={<Link href={ordersHref(locale, tab, Math.min(pageCount, page + 1))} />}
                    aria-label={dict.collection.pagination.next} disabled={page === pageCount}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          ) : null}
        </>
      ) : (
        <AccountEmptyState
          icon={<Package />} title={t.empty.title} text={t.empty.text}
          action={<Link href={productListPath(locale)} className={cn(buttonVariants({ size: 'lg' }), 'max-lg:h-12')}>{t.empty.shop}</Link>}
        />
      )}
    </div>
  );
}
