'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useForm, useWatch } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ChevronDown, ChevronUp } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { useCart } from '@/features/cart/use-cart';
import { useHandover } from '@/features/cart/use-handover';
import { useBuyNow } from '@/features/cart/use-buy-now';
import { toPricingFields, usePricedCart } from '@/features/cart/use-priced-cart';
import { useExpectedStatus, useSessionStore } from '@/features/session/session-store';
import { useMemberRequest } from '@/features/session/use-member-request';
import { openAuth } from '@/features/auth/auth-store';
import { showToast } from '@/features/toast/toast-store';
import { checkoutSchema, type CheckoutForm, type CheckoutFormInput } from '@/lib/checkout/schema';
import { saveOrder } from '@/lib/checkout/saved-orders';
import { apiRequest } from '@/lib/api/client';
import type { Order } from '@/lib/api/schemas/orders';
import { checkoutReadSchema, type CheckoutRead, type ShippingOptionLabel } from '@/lib/api/schemas/checkout';
import { CartSummaryCard } from '@/components/commerce/cart-summary-card';
import { CartTotals } from '@/components/commerce/cart-totals';
import { CheckoutFormSections, type CheckoutFieldName, type CheckoutFields } from '@/components/commerce/checkout-form-sections';
import { SignInBanner } from '@/components/commerce/sign-in-banner';
import { StickyActionBar } from '@/components/commerce/sticky-action-bar';
import { useDesktop } from '@/components/commerce/use-desktop';
import { PageContainer } from '@/components/layout/page-container';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { Skeleton } from '@/components/ui/skeleton';
import { useLocations } from '@/features/locations/use-locations';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { cartLinesToGa4Items, type AnalyticsEvent, type Ga4Basket } from '@/lib/analytics/events';
import { cn } from '@/lib/utils/cn';
import { fillCount } from '@/lib/i18n/fill';
import { stepOnFrom } from '@/lib/utils/step-on';
import { AddressBook } from '@/components/commerce/address-book';
import { AddressBookTrigger } from '@/components/commerce/address-book-trigger';
import { CheckoutOrderLines } from './checkout-order-lines';

/** The fields in the order they sit on the page: the first one with an error is the one focused. */
const FOCUS_ORDER = ['recipient', 'phone', 'loyaltyPhone', 'email', 'province', 'ward', 'line1', 'note', 'shippingOptionId', 'paymentMethod'] as const;

/** The element to focus for a field, found by its id: a text input or select trigger, or an option group's first radio. */
function focusTarget(field: (typeof FOCUS_ORDER)[number]): HTMLElement | null {
  const el = document.getElementById(field);
  return el?.querySelector<HTMLElement>('[role="radio"]') ?? el;
}

/**
 * Where placing an order lands (ADR-0025). QR goes to its transfer page (#205), COD to
 * success. E-wallet keeps its redirect intent on the order, but the mock's `redirectUrl`
 * is a placeholder host, so it lands on success until a real gateway is wired.
 */
function placedOrderPath(order: Order, locale: Locale): string {
  if (order.payment.intent?.qrCode) return `/${locale}/checkout/qr/${order.code}`;
  return `/${locale}/checkout/success?code=${encodeURIComponent(order.code)}`;
}

export function CheckoutView({ locale, dict, shippingOptions }: { locale: Locale; dict: Dictionary; shippingOptions: ShippingOptionLabel[] }) {
  const t = dict.checkout;
  const router = useRouter();
  // Only the ticked lines go to checkout; unticked ones stay in the cart (GLOSSARY.md "Cart Line").
  const { tickedLines: cartLines, hydrated, voucherCode: cartVoucherCode, setVoucherCode } = useCart();
  // Buy Now (spec §10): its line stands from its first sight, which after a reload is when the cart is read, to the end of this page:
  // placing the order clears it from the store, and the page must not show the cart's lines on its way out.
  const { buyNowLine: heldLine, clearBuyNowLine } = useBuyNow();
  const [buyNowLine, setBuyNowLine] = useState(heldLine);
  if (heldLine && !buyNowLine) setBuyNowLine(heldLine);
  const isBuyNow = buyNowLine !== null;
  const isWaiting = !hydrated && !isBuyNow;
  const fadeIn = useHandover(isWaiting);
  // The cart's pick belongs to the cart's lines: Buy Now prices and places with no code, so the best Voucher applies (Cart review, finding 15).
  const voucherCode = isBuyNow ? undefined : cartVoucherCode;
  // Memoized: `lines` is a dependency of usePricedCart's price-fetch effect.
  const lines = useMemo(() => (isBuyNow ? [buyNowLine] : cartLines), [isBuyNow, buyNowLine, cartLines]);
  const placing = useRef(false);
  const [accepted, setAccepted] = useState(false);

  const sessionStatus = useSessionStore((s) => s.status);
  const expectedStatus = useExpectedStatus();

  // It starts empty and no method is picked; a member's Address arrives from the checkout read below (ADR-0038). The form's values are
  // read back whole (`useWatch`) and drawn by the sections, which own no state of their own.
  const { control, setValue, getValues, reset, handleSubmit, formState: { errors, isSubmitted, isSubmitting } } = useForm<CheckoutFormInput, unknown, CheckoutForm>({
    resolver: zodResolver(checkoutSchema),
    shouldFocusError: false,
    defaultValues: {
      recipient: '', phone: '', loyaltyPhone: '', email: '', province: '', ward: '', line1: '', note: '', shippingOptionId: '',
    },
  });
  // Nothing to buy: the cart says so and has the way to the lenses. Not while an order is placed, nor after: its lines leave the cart then.
  const isEmpty = hydrated && lines.length === 0 && !isSubmitting && !accepted;
  useEffect(() => {
    if (isEmpty) router.replace(`/${locale}/cart`);
  }, [isEmpty, router, locale]);
  const values = useWatch({ control });
  const fields: CheckoutFields = {
    recipient: values.recipient ?? '', phone: values.phone ?? '', loyaltyPhone: values.loyaltyPhone ?? '',
    email: values.email ?? '', province: values.province ?? '', ward: values.ward ?? '',
    line1: values.line1 ?? '', note: values.note ?? '',
  };
  const setField = (name: CheckoutFieldName, value: string) =>
    setValue(name, value, { shouldValidate: isSubmitted });

  // An empty required field says so; a filled one that fails is the format message.
  const fieldErrors: Partial<Record<CheckoutFieldName, string>> = {};
  for (const name of Object.keys(fields) as CheckoutFieldName[]) {
    if (!errors[name]) continue;
    fieldErrors[name] = !fields[name].trim()
      ? t.errors.required
      : name === 'email' ? t.errors.invalidEmail : name === 'phone' || name === 'loyaltyPhone' ? t.errors.invalidPhone : t.errors.required;
  }

  // "Sử dụng" fills the form from the Address and the Loyalty Phone from the account; typing afterwards saves nothing.
  const sessionUser = useSessionStore((s) => s.user);
  const [bookOpen, setBookOpen] = useState(false);
  const applyAddress = (a: NonNullable<CheckoutRead['address']>, shouldValidate = isSubmitted) => {
    const opts = { shouldValidate };
    setValue('recipient', a.recipient, opts); setValue('phone', a.phone, opts);
    setValue('province', a.province, opts); setValue('ward', a.ward, opts); setValue('line1', a.line1, opts);
    // Only what there is: a blank would wipe what the shopper typed.
    if (sessionUser?.phone) setValue('loyaltyPhone', sessionUser.phone, opts);
    if (a.email) setValue('email', a.email, opts);
  };
  const memberId = sessionUser?.id;
  // Whose form this is, from the first member it met: their session may end in between, and a guest's typing stays theirs.
  const [formOwner, setFormOwner] = useState(memberId);
  if (memberId && memberId !== formOwner) setFormOwner(memberId);
  const memberRequest = useMemberRequest(formOwner);
  const filledFor = useRef(memberId);
  // A member's form starts with the one Address the backend sends, never over anything already typed or used.
  useEffect(() => {
    if (!memberId) return;
    // Another member signed in over it: what stands there is the last one's (B4).
    if (filledFor.current && filledFor.current !== memberId) reset();
    filledFor.current = memberId;
    let stale = false;
    void apiRequest<unknown>('/api/checkout').then((read) => {
      const address = read.ok ? checkoutReadSchema.safeParse(read.data).data?.address : undefined;
      const typed = getValues(['recipient', 'phone', 'loyaltyPhone', 'email', 'province', 'ward', 'line1']).some(Boolean);
      // Always revalidated: this closure's `isSubmitted` predates a "Pay" pressed while the read was in flight.
      if (!stale && address && !typed) applyAddress(address, true);
    });
    return () => { stale = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [memberId]);

  const locations = useLocations(fields.province);
  // The shipping selection reaches pricing once both are picked; before that it prices without shipping, as the cart does.
  const optionId = values.shippingOptionId || undefined;
  const shippingSelection = useMemo(
    () => (fields.province && optionId ? { province: fields.province, optionId } : undefined),
    [fields.province, optionId],
  );
  const { result: priced, isPending: pricePending, isError: priceFailed, retry: retryPrice } = usePricedCart(lines, { hydrated: hydrated || isBuyNow, sessionStatus: expectedStatus, shipping: shippingSelection, voucherCode });
  // Each once per opening: `begin_checkout` at the first server price, as `view_cart` is in the cart, then the first pick of each
  // method, with what checkout began with. No currency means that no line could be priced.
  const { track } = useAnalytics();
  const begun = useRef<Ga4Basket | null>(null);
  const counted = useRef(new Set<AnalyticsEvent['name']>());
  const { paymentMethod } = values;
  useEffect(() => {
    const countOnce = (event: AnalyticsEvent) => {
      if (counted.current.has(event.name)) return;
      counted.current.add(event.name);
      track(event);
    };
    try {
      if (!begun.current && priced?.currency) begun.current = { currency: priced.currency, value: priced.subtotal, items: cartLinesToGa4Items(lines, priced) };
      const basket = begun.current;
      if (!basket) return;
      countOnce({ name: 'begin_checkout', params: basket });
      if (optionId) countOnce({ name: 'add_shipping_info', params: { ...basket, shipping_tier: optionId } });
      if (paymentMethod) countOnce({ name: 'add_payment_info', params: { ...basket, payment_type: paymentMethod } });
    } catch (error) {
      console.error('A step of checkout was not counted', error); // a throw in an effect would take checkout to the error page
    }
  }, [priced, lines, optionId, paymentMethod, track]);
  // A refused pick is cleared from the cart; the response has already applied the best Voucher.
  const refusedCode = priced?.voucherError?.code;
  useEffect(() => {
    if (refusedCode && voucherCode?.toUpperCase() === refusedCode.toUpperCase()) setVoucherCode(undefined);
  }, [refusedCode, voucherCode, setVoucherCode]);
  // The server's currency, not the line snapshot (a catalogue currency change).
  const currency = priced?.currency ?? lines[0]?.currency ?? 'VND';
  // Placement refuses a cart with an unavailable line (ADR-0012), so the button is blocked here.
  const unpriced = priced?.unavailableLines ?? [];
  // The total on the button must be the one placement will charge (#299), so it waits for a current price.
  const priceNotCurrent = pricePending || priceFailed;

  const onInvalid = (invalid: Partial<Record<string, unknown>>) => {
    const first = FOCUS_ORDER.find((f) => invalid[f]);
    const el = first ? focusTarget(first) : null;
    el?.scrollIntoView?.({ block: 'center' });
    el?.focus({ preventScroll: true });
  };

  const onSubmit = async (data: CheckoutForm) => {
    if (placing.current) return;
    placing.current = true;
    const stepOn = stepOnFrom(router);
    const note = data.note?.trim();
    const result = await memberRequest<Order>('/api/orders', {
      method: 'POST',
      body: {
        ...toPricingFields(lines, voucherCode),
        address: { recipient: data.recipient, phone: data.phone, line1: data.line1, ward: data.ward, province: data.province },
        loyaltyPhone: data.loyaltyPhone,
        shippingOptionId: data.shippingOptionId,
        ...(data.email ? { email: data.email } : {}),
        ...(note ? { note } : {}),
        paymentMethod: data.paymentMethod,
      },
    });
    if (!result) {
      placing.current = false;
      return;
    }
    if (!result.ok) {
      // The form keeps its values and can be sent again.
      placing.current = false;
      showToast('error', t.errors.orderFailed);
      return;
    }
    // `placing` stays on and Pay goes off: until the next page shows, nothing here may place the order again (#508).
    setAccepted(true);
    if (isBuyNow) clearBuyNowLine();
    // For the success page, which fires `purchase` and takes the lines out of the cart (not a buy-now order's, spec §10).
    saveOrder({
      orderId: result.data.code, // the Order Code: the success page finds the order by it
      // What Google is told of the order: its name there is the id, never the code (#549).
      order: { id: result.data.id, totals: result.data.totals, lines: result.data.lines },
      lines,
      isBuyNow,
      paymentMethod: result.data.payment.method,
    });
    // In place of the form: Back must not open one that could place the order again (#566).
    stepOn(placedOrderPath(result.data, locale));
  };

  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const desktop = useDesktop();
  const [listOpen, setListOpen] = useState(true);
  const ListChevron = listOpen ? ChevronUp : ChevronDown;
  const orderLines = <CheckoutOrderLines lines={lines} priced={priced} locale={locale} dict={dict} />;
  const totalsCard = (title?: string, flat?: boolean, children?: React.ReactNode) => (
    <CartSummaryCard
      title={title} flat={flat}
      subtotal={priced?.subtotal ?? null} subtotalCount={itemCount}
      saved={priced ? priced.saved ?? 0 : null}
      shipping={priced?.shipping ?? null} total={priced?.total ?? null}
      failed={priceFailed} onRetry={retryPrice} unavailableNote={unpriced.some((l) => l.reason !== 'needsRx')} needsRxNote={unpriced.some((l) => l.reason === 'needsRx')}
      currency={currency} locale={locale} dict={dict}
    >
      {children}
    </CartSummaryCard>
  );
  // The cart lives on the device until it is read; the page waits in its new layout (spec #411), and stays there on the way to an empty cart.
  if (isWaiting || isEmpty) {
    return (
      // The key gives the content an element of its own: it could not fade in on the skeleton's.
      <PageContainer key="skeleton" className="pt-5 pb-0 md:pb-0 lg:pt-10 lg:pb-20">
        {/* The boxes of a member's checkout with one line, before its price: nothing moves at the handover (#594). A guest's sign-in banner comes with it: the server draws this for both. */}
        <Skeleton className="text-title-20 lg:text-title-48 mb-2 h-lh w-40 lg:mb-6 lg:w-64" />
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-10">
          <div className="flex flex-col gap-4 lg:gap-0">
            <Skeleton className="h-36.75 lg:hidden" />
            <div className="flex flex-col gap-12 py-5 lg:gap-10 lg:py-0">
              {/* Contact, shipping, payment. */}
              {['h-128 lg:h-117', 'h-32 lg:h-20.5', 'h-49.5 lg:h-65.5'].map((body) => (
                <div key={body} className="flex flex-col gap-3 lg:gap-6">
                  <Skeleton className="h-7 w-52 lg:h-10 lg:w-80" />
                  <Skeleton className={body} />
                </div>
              ))}
            </div>
          </div>
          <Skeleton className="h-51.75 lg:h-114" />
        </div>
      </PageContainer>
    );
  }

  return (
    <>
    {/* Departs from the frame on purpose (#576): no spacer for the bar here (1133:8708), as its room is kept under the footer.
        A phone's last card has its own 20. */}
    <PageContainer className={cn('pt-5 pb-0 md:pb-0 lg:pt-10 lg:pb-20', fadeIn)}>
      <h1 className="pb-2 text-title-20 text-neutral-1 lg:pb-6 lg:text-title-48">{t.title}</h1>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_520px] lg:gap-10">
        <div className="flex min-w-0 flex-col gap-4 lg:gap-0">
          {desktop || expectedStatus !== 'anonymous' ? null : (
            <SignInBanner dict={dict.signInBanner} onSignIn={() => openAuth('sign-in')} />
          )}
          {desktop ? null : (
            <Collapsible open={listOpen} onOpenChange={setListOpen} render={<section aria-labelledby="checkout-order-list" />} className="flex flex-col">
              <div className="flex h-7 items-center justify-between gap-3">
                <h2 id="checkout-order-list" className="text-body-18 text-neutral-1">{fillCount(t.summary.title, itemCount, locale)}</h2>
                <CollapsibleTrigger aria-controls="checkout-order-items" className="flex items-center gap-0.5 rounded-sm text-body-12 text-neutral-2 max-lg:tap-44 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
                  {listOpen ? t.summary.collapse : t.summary.expand}
                  <ListChevron aria-hidden className="size-3.5" />
                </CollapsibleTrigger>
              </div>
              <CollapsibleContent id="checkout-order-items" keepMounted>{orderLines}</CollapsibleContent>
            </Collapsible>
          )}
          <form id="checkout-form" onSubmit={(e) => void handleSubmit(onSubmit, onInvalid)(e)} noValidate>
            <CheckoutFormSections
              values={fields} errors={fieldErrors} onChange={setField} dict={dict}
              addressBook={sessionStatus === 'authenticated' ? (
                <>
                  <AddressBookTrigger dict={dict} onClick={() => setBookOpen(true)} />
                  <AddressBook open={bookOpen} onOpenChange={setBookOpen} onUse={applyAddress} dict={dict} />
                </>
              ) : null}
              locations={{ ...locations, onRetry: locations.retry }} shippingOptions={shippingOptions}
              shippingOptionId={optionId} onShippingOption={(id) => setValue('shippingOptionId', id, { shouldValidate: isSubmitted })}
              paymentMethod={values.paymentMethod}
              onPaymentMethod={(m) => setValue('paymentMethod', m, { shouldValidate: isSubmitted })}
              shippingError={errors.shippingOptionId ? t.errors.shippingRequired : undefined}
              paymentError={errors.paymentMethod ? t.errors.paymentRequired : undefined}
            />
          </form>
        </div>

        {/* Desktop: the card at the right; a phone has the list above the form and "Chi tiết thanh toán" under it. */}
        {desktop ? (
          <div className="lg:sticky lg:top-6 lg:self-start">{totalsCard(undefined, false, orderLines)}</div>
        ) : (
          totalsCard(dict.cart.paymentDetails, true)
        )}
      </div>
    </PageContainer>

    <StickyActionBar
      className={fadeIn}
      total={priced?.total ?? null} saved={priced?.saved ?? 0}
      label={t.pay} form="checkout-form"
      disabled={isSubmitting || accepted || unpriced.length > 0 || priceNotCurrent}
      currency={currency} locale={locale} dict={dict}
      details={(
        <CartTotals
          split={{ productDiscount: priced?.productDiscount, voucherDiscount: priced?.discount, voucherCode: priced?.appliedVouchers[0]?.code }}
          subtotal={priced?.subtotal ?? null} subtotalCount={itemCount}
          shipping={priced?.shipping ?? null} total={priced?.total ?? null}
          currency={currency} locale={locale} dict={dict}
        />
      )}
    />
    </>
  );
}
