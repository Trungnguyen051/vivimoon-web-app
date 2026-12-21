import { notFound } from 'next/navigation';
import { Package } from '@untitledui/icons';
import { AccountTitle } from '@/components/layout/account-frame';
import { OrderHistoryCard } from '@/components/commerce/order-history-card';
import { withProducts } from '@/components/commerce/history-lines';
import { Empty, EmptyHeader, EmptyMedia, EmptyTitle } from '@/components/ui/empty';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { Order } from '@/lib/api/schemas/orders';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';

export default async function OrderHistoryPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const orders = await readAccount<Order[]>('/api/orders');
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!orders) return null;
  const cards = await Promise.all(orders.map(async (order) => ({ order, lines: await withProducts(order.lines) })));

  return (
    <PageTransition>
      <>
        <div className="flex flex-col gap-4 lg:gap-6">
          <AccountTitle>{dict.orders.title}</AccountTitle>

          {orders.length === 0 ? (
            <Empty>
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Package />
                </EmptyMedia>
                <EmptyTitle>{dict.orders.empty}</EmptyTitle>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="flex flex-col gap-3">
              {cards.map(({ order, lines }) => (
                <li key={order.id}>
                  <OrderHistoryCard order={order} lines={lines} locale={locale} dict={dict} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </>
    </PageTransition>
  );
}
