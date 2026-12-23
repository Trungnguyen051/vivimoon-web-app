import { cache } from 'react';
import type { Metadata } from 'next';
import { notFound, redirect, unstable_rethrow } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { firstParam } from '@/lib/utils/search-params';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { ApiResult } from '@/lib/api/client';
import { normalizeOrderCode, type PaymentOrder } from '@/lib/api/schemas/orders';
import { catalog } from '@/lib/api/resources/catalog';
import { SuccessView, SuccessWithoutOrder } from './success-view';
import { PageTransition } from '@/components/layout/page-transition';
import { pageMetadata } from '@/lib/seo/page-metadata';

type SuccessPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * Through the route, not the resource: the placed order lives in its module instance (ADR-0002). `null` is "no such order",
 * `'failed'` any other failure: the order may be an unpaid QR one, so what the browser saved decides (`SuccessWithoutOrder`).
 * Cached, so the tab's title and the page share one read and one log line.
 */
const readOrder = cache(async (code: string): Promise<PaymentOrder | null | 'failed'> => {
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
});

/**
 * The order the address names. With the QR page's mark (`from=qr`) no order at all is a failed read: that page has just read it.
 */
async function readAddress(searchParams: SuccessPageProps['searchParams']) {
  const query = await searchParams;
  const code = normalizeOrderCode(firstParam(query.code) ?? '');
  const fromQr = firstParam(query.from) === 'qr';
  const read = (code ? await readOrder(code) : null) ?? (fromQr ? 'failed' : null);
  return { code, fromQr, read };
}

// The Order Code is the credential (ADR-0022) and sits in this URL: keep it out of Referer headers.
export async function generateMetadata({ params, searchParams }: SuccessPageProps): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { read } = await readAddress(searchParams);
  const dict = getDictionary(locale);
  // After a failed read the error page may follow, for an unpaid QR order too: the tab must not say it succeeded.
  const title = read === 'failed' ? dict.checkout.title : dict.orderSuccess.title;
  return { ...pageMetadata({ locale, path: '/checkout/success', title, listed: false }), referrer: 'no-referrer' };
}

/**
 * "Đặt hàng thành công!" (#206), keyed by `?code=`. With no order to show (a missing or unknown code, a failed read) the browser
 * decides: thanks without the order's details, the order's QR page, or the error page.
 */
export default async function SuccessPage({ params, searchParams }: SuccessPageProps) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  const [{ code, fromQr, read }, lenses] = await Promise.all([
    readAddress(searchParams),
    // The order is placed: a failed row read must not cost the shopper the page, so the row is left out and the log says it.
    catalog.listProducts({ sort: 'bestselling' }).catch((error) => {
      console.error('Success lens row read failed', error);
      return [];
    }),
  ]);

  // Forwarding a marked address back would send the two pages round in a circle, and a shopper can type the mark: the error page,
  // whatever the browser saved. Its retry reads again.
  if (fromQr && read === 'failed') throw new Error('Success order read failed');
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
