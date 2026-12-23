import type { Metadata } from 'next';
import { notFound, redirect, unstable_rethrow } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { ApiResult } from '@/lib/api/client';
import { normalizeOrderCode, type PaymentOrder } from '@/lib/api/schemas/orders';
import { catalog } from '@/lib/api/resources/catalog';
import { SuccessView, SuccessWithoutOrder } from './success-view';
import { PageTransition } from '@/components/layout/page-transition';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

// The Order Code is the credential (ADR-0022) and sits in this URL: keep it out of Referer headers.
const titled = fixedPageMetadata({ path: '/checkout/success', listed: false, title: (dict) => dict.orderSuccess.title });
export async function generateMetadata(props: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  return { ...(await titled(props)), referrer: 'no-referrer' };
}

/**
 * Through the route, not the resource: the placed order lives in its module instance (ADR-0002). `null` is "no such order",
 * `'failed'` any other failure: the order may be an unpaid QR one, so what the browser saved decides (`SuccessWithoutOrder`).
 */
async function readOrder(code: string): Promise<PaymentOrder | null | 'failed'> {
  try {
    const response = await fetchViaSelf(`/api/orders/payment?code=${encodeURIComponent(code)}`);
    if (response.status === 404) return null;
    const result = (await response.json()) as ApiResult<PaymentOrder>;
    if (!result.ok) throw new Error(result.error.message);
    return result.data;
  } catch (error) {
    unstable_rethrow(error);
    // The server log's only trace: the error page a browser may then show has no digest.
    console.error('Success order lookup failed', error);
    return 'failed';
  }
}

/**
 * "Đặt hàng thành công!" (#206), keyed by `?code=`. With no order to show (a missing or unknown code, a failed read) the browser
 * decides: thanks without the order's details, the order's QR page, or the error page.
 */
export default async function SuccessPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = (await searchParams).code;
  const raw = Array.isArray(query) ? query[0] : query;
  const code = normalizeOrderCode(raw ?? '');

  const [read, lenses] = await Promise.all([
    code ? readOrder(code) : null,
    // The order is placed: a failed row read must not cost the shopper the page, so the row is left out.
    catalog.listProducts({ sort: 'bestselling' }).catch(() => []),
  ]);

  const order = read === 'failed' ? null : read;

  // A cancelled order is not a purchase: same destination as the QR page's cancelled redirect.
  if (order?.status === 'cancelled') redirect(`/${locale}/cart`);
  // An unpaid QR order is not a purchase yet. Forwarded here, on the server, so the view that counts it and empties the cart never
  // mounts. The QR page forwards back only paid or non-QR orders, so the two cannot loop.
  if (order?.payment.method === 'qr' && order.payment.status !== 'paid') redirect(`/${locale}/checkout/qr/${order.code}`);

  const view = { lenses: lenses.slice(0, 8), locale, dict: getDictionary(locale) };
  return (
    <PageTransition>
      {order ? <SuccessView order={order} {...view} /> : <SuccessWithoutOrder code={code} readFailed={read === 'failed'} {...view} />}
    </PageTransition>
  );
}
