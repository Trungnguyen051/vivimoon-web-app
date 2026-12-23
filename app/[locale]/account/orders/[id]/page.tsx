import type { Metadata } from 'next';
import { notFound, unstable_rethrow } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { withProducts } from '@/components/commerce/history-lines';
import type { Order } from '@/lib/api/schemas/orders';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../../read-account';
import { OrderDetail } from './order-detail';
import { pageMetadata } from '@/lib/seo/page-metadata';

const readOrder = (id: string) => readAccount<Order>(`/api/orders/${encodeURIComponent(id)}`);

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  // An unknown order's tab says so, and not "Đơn hàng". React asks once for this and the page (same address, same cookies).
  try {
    await readOrder(id);
  } catch (error) {
    // Only "not found" leaves here: any other failure is the page's to show, and a throw would drop the title and the mark.
    unstable_rethrow(error);
  }
  return pageMetadata({ locale, path: `/account/orders/${id}`, title: getDictionary(locale).orderDetail.title, listed: false });
}

export default async function OrderDetailPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale: raw, id } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);

  const order = await readOrder(id);
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!order) return null;

  const lines = await withProducts(order.lines);

  return (
    <PageTransition>
      <OrderDetail order={order} lines={lines} locale={locale} dict={dict} />
    </PageTransition>
  );
}
