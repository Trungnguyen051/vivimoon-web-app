import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { ApiResult } from '@/lib/api/client';
import { firstParam } from '@/lib/utils/search-params';
import { normalizeOrderCode, type PublicOrder } from '@/lib/api/schemas/orders';
import { withProducts } from '@/components/commerce/history-lines';
import { PageTransition } from '@/components/layout/page-transition';
import { TrackOrderView } from './track-view';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

// The Order Code is the credential (ADR-0022) and sits in this page's URL —
// keep it out of the Referer header of anything the page links to or loads.
const titled = fixedPageMetadata({ path: '/orders/track', listed: false, title: (dict) => dict.nav.orderTracking });
export async function generateMetadata(props: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { ...(await titled(props)), referrer: 'no-referrer' };
}

/**
 * Through the same-origin route rather than the orders resource directly: an
 * order placed during this server's life lives in the route handler's module
 * instance, not this page's (ADR-0002). `null` is "no order has that code".
 */
async function lookUpOrder(code: string): Promise<PublicOrder | null> {
  const response = await fetchViaSelf(`/api/orders/track?code=${encodeURIComponent(code)}`);
  if (response.status === 404) return null;
  const result = (await response.json()) as ApiResult<PublicOrder>;
  if (!result.ok) throw new Error(`order lookup failed: ${result.error.message}`);
  return result.data;
}

export default async function TrackOrderPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;

  const typed = firstParam((await searchParams).code)?.trim() ?? '';
  const order = normalizeOrderCode(typed) ? await lookUpOrder(typed) : undefined;
  const lines = order ? await withProducts(order.lines) : [];

  return (
    <PageTransition>
      <TrackOrderView order={order} lines={lines} typed={typed} locale={locale} dict={getDictionary(locale)} />
    </PageTransition>
  );
}
