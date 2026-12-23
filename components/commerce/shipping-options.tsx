'use client';
import { useId } from 'react';
import { Flash, Truck01 } from '@untitledui/icons';
import type { ShippingOptionLabel } from '@/lib/api/schemas/checkout';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { RadioGroup } from '@/components/ui/radio-group';
import { RadioCard } from './radio-card';

/**
 * Checkout's "Vận chuyển" choice: one card per Shipping Option the backend offers, side by side on desktop and
 * stacked on a phone, no fee, nothing picked until the shopper picks. The lightning is for the option with id
 * `express`, the truck for any other. Pass `error` once "Thanh toán" was pressed with none picked.
 *
 * @summary Shipping Option radio cards with an optional error.
 */
export function ShippingOptions({ options, value, onChange, dict, error }: {
  options: ShippingOptionLabel[];
  /** The picked option's id, or `undefined` while nothing is picked. */
  value: string | undefined;
  onChange: (id: string) => void;
  dict: Dictionary;
  /** Shown under the options, in red. */
  error?: string;
}) {
  const errorId = useId();
  return (
    <div className="flex flex-col gap-3">
      <RadioGroup
        aria-label={dict.checkout.shipping.title} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined}
        value={value ?? null} onValueChange={(picked) => { if (picked) onChange(picked); }} className="gap-3 lg:grid-cols-2 lg:gap-2"
      >
        {options.map((o) => (
          <RadioCard
            key={o.id} value={o.id} icon={o.id === 'express' ? Flash : Truck01} title={o.label}
          />
        ))}
      </RadioGroup>
      {/* Mounted before its text arrives, so the message is announced; empty, it takes no room. */}
      <p id={errorId} role="alert" className="text-body-12 text-red-2 empty:hidden">{error}</p>
    </div>
  );
}
