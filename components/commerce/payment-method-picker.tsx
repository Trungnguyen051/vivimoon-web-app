'use client';
import { QrCode01, Truck01 } from '@untitledui/icons';
import { paymentMethods, type PaymentMethodOption } from '@/lib/payments/methods';
import type { PaymentMethodType } from '@/lib/api/schemas/payments';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { RadioCard } from './radio-card';

const ICONS: Partial<Record<PaymentMethodType, typeof Truck01>> = { qr: QrCode01, cod: Truck01 };
/** The MoMo mark, exported from the frame (node 1097:68346). */
const MARKS: Partial<Record<PaymentMethodType, string>> = { ewallet: '/payment/momo.png' };

/**
 * Checkout's "Thanh toán" options (ADR-0025), one under the other, nothing picked until the shopper picks.
 * Renders whatever `methods` holds, never a hardcoded list. Pass `error` once "Thanh toán" was pressed
 * with none picked; use `ShippingOptions` for the delivery choice.
 *
 * @summary Payment method radio cards with an optional error.
 */
export function PaymentMethodPicker({
  value, onChange, dict, error, methods = paymentMethods,
}: {
  /** The picked method, or `undefined` while nothing is picked. */
  value: string | undefined;
  onChange: (type: PaymentMethodType) => void;
  dict: Dictionary;
  /** Shown under the options, in red. */
  error?: string;
  methods?: PaymentMethodOption[];
}) {
  const t = dict.checkout.payment;
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label={t.title} aria-invalid={Boolean(error)} className="flex flex-col gap-3 lg:gap-2">
        {methods.map((m) => (
          <RadioCard
            key={m.type}
            name="payment-method"
            value={m.type}
            checked={value === m.type}
            onChange={() => onChange(m.type)}
            icon={ICONS[m.type]}
            mark={MARKS[m.type]}
            title={t.methods[m.type as keyof typeof t.methods]?.name ?? m.type}
          />
        ))}
      </div>
      {error ? <p role="alert" className="text-body-12 text-red-2">{error}</p> : null}
    </div>
  );
}
