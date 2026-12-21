import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { ApiResult } from '@/lib/api/client';
import type { PaymentOrder } from '@/lib/api/schemas/orders';
import { catalog } from '@/lib/api/resources/catalog';
import { lensLineOf } from '@/lib/products/lens-line';
import { shipping } from '@/lib/api/resources/shipping';
import type { CartLine } from '@/lib/api/schemas/cart';
import { QrTransferView } from './qr-transfer-view';
import { PageTransition } from '@/components/layout/page-transition';

// The Order Code is the credential (ADR-0022) and sits in this URL: keep it out of Referer headers.
export const metadata: Metadata = { referrer: 'no-referrer' };

/** "Quét mã để thanh toán" (#205), keyed by Order Code, in the checkout layout. */
export default async function QrTransferPage({ params }: { params: Promise<{ locale: string; code: string }> }) {
  const { locale, code } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  // Through the route, not the resource: placement and payment changes live in its module instance (ADR-0002).
  const response = await fetchViaSelf(`/api/orders/payment?code=${encodeURIComponent(code)}`);
  if (response.status === 404) notFound();
  const result = (await response.json()) as ApiResult<PaymentOrder>;
  if (!result.ok) throw new Error(`QR order lookup failed: ${result.error.message}`);
  const order = result.data;
  // A cancelled order has nothing to pay: back to the cart (Back or a reload after "Huỷ đơn hàng").
  if (order.status === 'cancelled') redirect(`/${locale}/cart`);
  // Nothing left to transfer: a paid or COD order belongs on success.
  if (order.payment.method !== 'qr' || order.payment.status === 'paid') redirect(`/${locale}/checkout/success?code=${encodeURIComponent(order.code)}`);

  const [lines, shippingOptions] = await Promise.all([
    Promise.all(
      order.lines.map(async (line): Promise<CartLine> => {
        const found = await catalog.getVariantById(line.variantId);
        const product = found?.product;
        const base = {
          lineKey: line.lineKey, productId: product?.id ?? line.variantId, variantId: line.variantId, sku: found?.variant.sku ?? '',
          unitPrice: line.unitPrice, currency: line.currency, quantity: line.quantity, image: product?.images[0],
          variantLabel: line.variantLabel, purchaseUnit: line.purchaseUnit, rx: line.rx,
          name: product?.name ?? line.variantId,
        };
        return product && product.kind !== 'accessory'
          ? { ...base, lensLine: lensLineOf(product.specs.material), replacement: product.replacement }
          : base;
      }),
    ),
    // The option's label comes from the shipping module's options read (spec #411).
    shipping.options(locale),
  ]);
  const shippingLabel = shippingOptions.find((o) => o.id === order.shippingMethod)?.label;

  // A server component renders once per request; this clock seeds the first paint so it hydrates unchanged.
  return (
    <PageTransition>
      {/* eslint-disable-next-line react-hooks/purity */}
      <QrTransferView order={order} lines={lines} shippingLabel={shippingLabel} now={Date.now()} locale={locale} dict={dict} />
    </PageTransition>
  );
}
