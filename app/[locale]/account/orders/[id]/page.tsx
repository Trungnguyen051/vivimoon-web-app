import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { withProducts } from '@/components/commerce/history-lines';
import { OrderDetailView } from '@/components/commerce/order-detail-view';
import type { Order } from '@/lib/api/schemas/orders';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../../read-account';

export default async function OrderDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const order = await readAccount<Order>(`/api/orders/${encodeURIComponent(id)}`);
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!order) return null;

  const lines = await withProducts(order.lines);

  return (
    <PageTransition>
      <OrderDetailView order={order} lines={lines} locale={locale} dict={dict} signedIn />
    </PageTransition>
  );
}
