import type { Locale } from '@/lib/i18n/config';
import type { OrderStatus } from './statuses';

/**
 * The five display statuses of the order pills and tabs (ADR 0039), plus `returned`, which keeps its own label in a
 * neutral pill and has no tab. The one mapping from the app's eight statuses: the pill, the tab ids and the mock's
 * filter all read it, and a new status fails to compile until it is placed here.
 */
export const DISPLAY_STATUS = {
  placed: 'pending',
  confirmed: 'packing',
  packed: 'packing',
  shipped: 'shipping',
  out_for_delivery: 'shipping',
  delivered: 'delivered',
  cancelled: 'cancelled',
  returned: 'returned',
} as const satisfies Record<OrderStatus, string>;

export type DisplayStatus = (typeof DISPLAY_STATUS)[OrderStatus];

/** The order history's tabs, in the drawn order: "Tất cả", then the display statuses that have a tab. */
export const ORDER_TABS = ['all', 'pending', 'packing', 'shipping', 'delivered', 'cancelled'] as const;
export type OrderTab = (typeof ORDER_TABS)[number];

/** One value for every tab, keyed by the list above: the one place the keys of `ORDER_TABS` become a typed record. */
export const tabRecord = <T>(make: (tab: OrderTab) => T): Record<OrderTab, T> => Object.fromEntries(ORDER_TABS.map((tab) => [tab, make(tab)])) as Record<OrderTab, T>;

/** Orders a page of the history shows. */
export const ORDERS_PAGE_SIZE = 10;

/** Whether an order of this status is listed under the tab: every order under "all", the rest by display status. */
export const orderInTab = (status: OrderStatus, tab: OrderTab): boolean => tab === 'all' || DISPLAY_STATUS[status] === tab;

/** `?status=`: a malformed or absent value reads as "all" (spec #425). */
export const parseOrderTab = (raw: string | undefined): OrderTab => ORDER_TABS.find((tab) => tab === raw) ?? 'all';

/** `?page=`: a whole number from 1; anything else reads as 1. */
export function parseOrderPage(raw: string | undefined): number {
  const n = Number(raw);
  return raw !== undefined && Number.isSafeInteger(n) && n >= 1 ? n : 1;
}

/** The order history's address: the tab and the page, each left out when it is the default ("all", page 1). */
export function ordersHref(locale: Locale, tab: OrderTab = 'all', page = 1): string {
  const query = new URLSearchParams();
  if (tab !== 'all') query.set('status', tab);
  if (page > 1) query.set('page', String(page));
  const search = query.toString();
  return `/${locale}/account/orders${search ? `?${search}` : ''}`;
}
