import type { Metadata } from 'next';
import { notFound, unstable_rethrow } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { withProducts } from '@/components/commerce/history-lines';
import { Arrive } from '@/components/layout/arrive';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { readOrder } from './read-order';
import { SessionEnded } from '../../session-ended';
import { OrderDetail } from './order-detail';
import { pageMetadata } from '@/lib/seo/page-metadata';

export async function generateMetadata({ params }: { params: Promise<{ locale: string; id: string }> }): Promise<Metadata> {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  // An unknown order's tab says so, and not "Đơn hàng". The layout answers 404 for it.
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
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!order) return <SessionEnded />;

  const lines = await withProducts(order.lines);

  return (
    <PageTransition>
      <PageTop once />
      <Arrive />
      <OrderDetail order={order} lines={lines} locale={locale} dict={dict} />
    </PageTransition>
  );
}
