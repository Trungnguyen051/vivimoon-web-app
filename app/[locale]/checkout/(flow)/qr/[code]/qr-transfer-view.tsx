'use client';
import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Check, ChevronDown, ChevronUp } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { CartLine } from '@/lib/api/schemas/cart';
import type { PaymentAction, PaymentOrder } from '@/lib/api/schemas/orders';
import { apiRequest } from '@/lib/api/client';
import { qrExpiresAt } from '@/lib/orders/qr-hold';
import { showToast } from '@/features/toast/toast-store';
import { Button } from '@/components/ui/button';
import { Collapsible, CollapsibleTrigger } from '@/components/ui/collapsible';
import { AlertDialog, AlertDialogContent, AlertDialogDescription, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { CartTotals } from '@/components/commerce/cart-totals';
import { useDesktop } from '@/components/commerce/use-desktop';
import { PageContainer } from '@/components/layout/page-container';
import { fill } from '@/lib/i18n/fill';
import { stepOnFrom } from '@/lib/utils/step-on';
import { dropSavedOrder } from '@/lib/checkout/saved-orders';
import { CheckoutOrderLines } from '../../checkout-order-lines';

const mmss = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
};

/** Phones show this many lines before "Xem thêm". */
const COLLAPSED_LINES = 2;

/**
 * @summary The QR payment page from props: the code placeholder, the countdown, "Huỷ đơn hàng" and "Chuyển khoản thành công", beside the order card.
 *
 * Frames 1097:69079 (desktop guest), 1098:77598 (desktop member), 1135:9727 (mobile). The countdown runs from the order's own
 * times, so a reload resumes it; `now` is the server's clock for the first render. `lines` are the order's lines with their
 * titles and pictures, looked up by the server page; `shippingLabel` is the order's Shipping Option in the shopper's language.
 */
export function QrTransferView({
  order: initial, lines, shippingLabel, now: serverNow, locale, dict,
}: { order: PaymentOrder; lines: CartLine[]; shippingLabel?: string; now: number; locale: Locale; dict: Dictionary }) {
  const t = dict.qrPayment;
  const router = useRouter();
  const desktop = useDesktop();
  const [order, setOrder] = useState(initial);
  const [now, setNow] = useState(serverNow);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const cancelButton = useRef<HTMLButtonElement>(null);

  const remaining = qrExpiresAt(order) - now;
  const expired = order.payment.status === 'expired' || remaining <= 0;

  useEffect(() => {
    if (expired) return;
    const tick = () => setNow(Date.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [expired]);

  const act = async (action: PaymentAction) => {
    setBusy(true);
    const stepOn = stepOnFrom(router);
    setError(false);
    const result = await apiRequest<PaymentOrder>('/api/orders/payment', { method: 'POST', body: { code: order.code, action } });
    let done = action;
    if (!result.ok) {
      // Refused: it may be paid, cancelled or renewed already, in another tab or by a press whose answer was lost. Paid or cancelled, this page is over as well.
      const latest = result.error.code === 'conflict' ? await apiRequest<PaymentOrder>(`/api/orders/payment?code=${encodeURIComponent(order.code)}`) : result;
      const isCancelled = latest.ok && latest.data.status === 'cancelled';
      if (!isCancelled && !(latest.ok && latest.data.payment.status === 'paid')) {
        if (latest.ok) {
          setOrder(latest.data);
          setNow(Date.now());
        }
        // Renewed already is what "Tạo mã QR mới" asked for.
        setError(!(action === 'renew' && latest.ok && latest.data.payment.status === 'pending'));
        setBusy(false);
        return;
      }
      done = isCancelled ? 'cancel' : 'confirm';
    } else if (action === 'renew') {
      setOrder(result.data);
      setNow(Date.now());
      setBusy(false);
      return;
    }
    if (done === 'cancel') {
      // The toast store outlives the page, so the cart shows it on arrival.
      dropSavedOrder(order.code); // the cancelled order is not a purchase
      showToast('success', t.cancelled);
      stepOn(`/${locale}/cart`);
      return;
    }
    stepOn(`/${locale}/checkout/success?code=${encodeURIComponent(order.code)}`);
  };

  const { address } = order;
  const collapsible = !desktop && lines.length > COLLAPSED_LINES;
  const Chevron = showAll ? ChevronUp : ChevronDown;
  const info: { key: string; label: string; value: string; desktopOnly?: boolean }[] = [
    { key: 'recipient', label: t.recipient, value: address.recipient },
    { key: 'phone', label: t.phone, value: address.phone },
    { key: 'address', label: t.address, value: [address.line1, address.ward, address.province].join(', ') },
    ...(shippingLabel ? [{ key: 'shipping', label: t.shipping, value: shippingLabel, desktopOnly: true }] : []),
  ];

  return (
    <PageContainer className="pt-5 pb-1 md:pb-1 lg:pt-10 lg:pb-20">
      <h1 className="pb-2 text-title-20 text-neutral-1 lg:pb-6 lg:text-title-48">{t.title}</h1>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-10">
        <section aria-label={t.scanTitle} className="flex min-w-0 flex-col items-center gap-3 text-center max-lg:pt-4 lg:gap-10">
          <div className="flex flex-col items-center gap-3 lg:gap-4">
            {expired ? (
              <div role="alert" className="flex w-full max-w-[560px] flex-col items-center gap-2 rounded-2xl bg-neutral-6 px-5 py-8">
                <p className="text-body-18 text-neutral-1 lg:text-body-28">{t.expiredTitle}</p>
                <p className="text-body-14 text-neutral-2 lg:text-body-16">{t.expiredBody}</p>
              </div>
            ) : (
              <>
                {/* shortcut: a grey placeholder until Vivimoon supplies the code and payment details (owner, on #311); render the gateway's QR here then. */}
                <div
                  role="img" aria-label={fill(t.qrLabel, { code: order.code })} data-qr={order.payment.intent?.qrCode}
                  className="flex size-[220px] items-center justify-center rounded-[20px] bg-neutral-6 text-body-14 text-neutral-3 lg:size-80 lg:rounded-[40px]"
                >
                  {t.qrPlaceholder}
                </div>
                <p className="flex items-center gap-1.5 rounded-full bg-neutral-6 px-3 py-1.5 text-body-12 text-neutral-2 lg:gap-2 lg:px-4 lg:py-2 lg:text-body-16">
                  {t.expiresIn}
                  <time role="timer" aria-live="off" className="text-body-14 text-red-2 tabular-nums lg:text-body-18">{mmss(remaining)}</time>
                </p>
              </>
            )}
          </div>
          {expired ? null : (
            <div className="flex flex-col items-center gap-3 lg:gap-2">
              <h2 className="text-body-18 text-neutral-1 lg:text-body-28">{t.scanTitle}</h2>
              <p className="text-body-14 text-neutral-2 lg:text-body-16">{t.scanHint}</p>
            </div>
          )}
          {error ? <p role="alert" className="text-body-14 text-red-2">{t.failed}</p> : null}
          {/* Cancel first side by side; stacked on a phone with the confirm on top. */}
          <div className="flex w-full flex-col-reverse gap-2 lg:flex-row lg:justify-center lg:gap-6">
            {/* Focus comes back here as the cancel is sent, so it stays focusable while off; that makes it `aria-disabled`, which the kit's `disabled:` colours miss. */}
            <Button
              ref={cancelButton} type="button" variant="outline" tone="red" size="lg" disabled={busy} focusableWhenDisabled onClick={() => setConfirming(true)}
              className="w-full aria-disabled:pointer-events-none aria-disabled:border-neutral-4 aria-disabled:text-neutral-4 lg:w-auto"
            >
              {t.cancel}
            </Button>
            {expired ? (
              <Button type="button" tone="gold" size="lg" disabled={busy} onClick={() => void act('renew')} className="w-full lg:w-auto">{t.newQr}</Button>
            ) : (
              <Button type="button" tone="gold" size="lg" disabled={busy} onClick={() => void act('confirm')} className="w-full lg:w-auto">
                <Check aria-hidden />{t.paid}
              </Button>
            )}
          </div>
        </section>

        <Collapsible
          open={showAll} onOpenChange={setShowAll} render={<section aria-labelledby="qr-order" />}
          className="flex flex-col gap-4 border-t-8 border-neutral-6 bg-white px-4 py-5 max-lg:-mx-4 lg:gap-5 lg:self-start lg:rounded-[40px] lg:border lg:border-neutral-5 lg:p-8 lg:shadow-[0_0_6px_#00000014]"
        >
          <h2 id="qr-order" className="text-body-18 text-neutral-1 lg:text-title-28">{t.card}</h2>
          <dl className="flex flex-col gap-3 text-body-14 lg:text-body-16">
            {info.map((row) => (
              <div key={row.key} className={row.desktopOnly ? 'hidden items-start justify-between gap-4 lg:flex' : 'flex items-start justify-between gap-4'}>
                <dt className="shrink-0 text-neutral-2">{row.label}</dt>
                <dd className="max-w-[67%] text-right text-neutral-1">{row.value}</dd>
              </div>
            ))}
          </dl>
          <hr className="border-0 border-t border-neutral-5" />
          <div className="lg:max-h-[420px] lg:overflow-y-auto" data-testid="qr-lines">
            <CheckoutOrderLines
              lines={lines} priced={order} locale={locale} dict={dict}
              more={collapsible ? { id: 'qr-more-lines', after: COLLAPSED_LINES, open: showAll } : undefined}
            />
          </div>
          {collapsible ? (
            <CollapsibleTrigger aria-controls="qr-more-lines" className="flex items-center justify-center gap-1 text-body-14 text-neutral-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
              {showAll ? t.showLess : fill(t.showMore, { n: lines.length - COLLAPSED_LINES })}
              <Chevron aria-hidden className="size-3.5" />
            </CollapsibleTrigger>
          ) : null}
          <CartTotals
            subtotal={order.totals.subtotal} subtotalCount={lines.reduce((n, l) => n + l.quantity, 0)}
            saved={order.totals.discount} shipping={order.totals.shipping} total={order.totals.total}
            currency={order.totals.currency} locale={locale} dict={dict}
          />
        </Collapsible>
      </div>
      {/* "Huỷ đơn hàng" asks first (owner, on #411), then cancels at once as before. */}
      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        {/* Named, as Safari does not focus a tapped button. */}
        <AlertDialogContent closeLabel={dict.common.close} finalFocus={cancelButton}>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.cancelTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.cancelBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1" onClick={() => setConfirming(false)}>{t.cancelKeep}</Button>
            <Button tone="red" className="flex-1" disabled={busy} onClick={() => { setConfirming(false); void act('cancel'); }}>{t.cancel}</Button>
          </div>
        </AlertDialogContent>
      </AlertDialog>
    </PageContainer>
  );
}
