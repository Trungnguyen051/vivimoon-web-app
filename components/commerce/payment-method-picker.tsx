'use client';
import type { StaticImageData } from 'next/image';
import { useId } from 'react';
import { QrCode01, Truck01 } from '@untitledui/icons';
import { paymentMethods, type PaymentMethodOption } from '@/lib/payments/methods';
import type { PaymentMethodType } from '@/lib/api/schemas/payments';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { RadioGroup } from '@/components/ui/radio-group';
import { RadioCard } from './radio-card';
import momo from '@/assets/payment/momo.png';

/** How each method looks: a glyph, or (MoMo, exported from frame node 1097:68346) a picture filling the tile. */
const LOOK: Record<PaymentMethodType, { icon?: typeof Truck01; mark?: StaticImageData }> = {
  qr: { icon: QrCode01 }, cod: { icon: Truck01 }, ewallet: { mark: momo },
};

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
  const names: Record<string, { name: string }> = t.methods;
  const errorId = useId();
  return (
    <div className="flex flex-col gap-3">
      <RadioGroup
        id="paymentMethod"
        aria-label={t.title} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined}
        value={value ?? null}
        onValueChange={(picked) => { const method = methods.find((m) => m.type === picked); if (method) onChange(method.type); }}
        className="gap-3 lg:gap-2"
      >
        {methods.map((m) => (
          <RadioCard
            key={m.type}
            value={m.type}
            icon={LOOK[m.type]?.icon}
            mark={LOOK[m.type]?.mark}
            title={names[m.type]?.name ?? m.type}
          />
        ))}
      </RadioGroup>
      {/* Mounted before its text arrives, so the message is announced; empty, it takes no room. */}
      <p id={errorId} role="alert" className="text-body-12 text-red-2 empty:hidden">{error}</p>
    </div>
  );
}
