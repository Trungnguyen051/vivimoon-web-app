import { notFound } from 'next/navigation';
import { withProducts } from '@/components/commerce/history-lines';
import { Arrive } from '@/components/layout/arrive';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import type { OrderList } from '@/lib/api/schemas/orders';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { parseOrderPage, parseOrderTab } from '@/lib/orders/display-status';
import { firstParam } from '@/lib/utils/search-params';
import { readAccount } from '../../read-account';
import { SessionEnded } from '../../session-ended';
import { OrdersView } from '../orders-view';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/account/orders', listed: false, title: (dict) => dict.orders.title });

/** `/account/orders?status=&page=`: the tab and the page are the address, so Back returns to them (ADR 0039). */
export default async function OrderHistoryPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const tab = parseOrderTab(firstParam(query.status));
  const page = parseOrderPage(firstParam(query.page));

  const list = await readAccount<OrderList>(`/api/orders?status=${tab}&page=${page}`);
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!list) return <SessionEnded />;
  const { orders, ...rest } = list;
  const cards = await Promise.all(orders.map(async (order) => ({ order, lines: await withProducts(order.lines) })));

  return (
    <PageTransition>
      <PageTop once />
      <Arrive list={JSON.stringify({ tab, page })} />
      <OrdersView list={rest} cards={cards} tab={tab} locale={locale} dict={dict} />
    </PageTransition>
  );
}
