import { shippingRates, defaultShippingOptions, shippingOptionLabels } from '@/content/mock';
import type { ShippingOption, ShippingOptionLabel } from '@/lib/api/schemas/checkout';
import type { Locale } from '@/lib/i18n/config';

/** Thrown by the mock so the route handler can map it to an envelope. */
export class ShippingError extends Error {
  constructor(message: string, readonly code: 'not_found' | 'validation_failed') {
    super(message);
    this.name = 'ShippingError';
  }
}

export const mockShipping = {
  /** The options on offer, before any address is typed (checkout lists them first): id and label in the shopper's language. */
  async options(locale: Locale): Promise<ShippingOptionLabel[]> {
    return shippingOptionLabels[locale];
  },

  /**
   * Rates are keyed by province only — no weight/volume model in
   * M2. An unknown province gets `defaultShippingOptions` rather
   * than an error: a shopper mistyping or picking an address outside the
   * fixture table must still be able to check out.
   */
  async quote({ province }: { province: string }): Promise<ShippingOption[]> {
    return shippingRates[province] ?? defaultShippingOptions;
  },
};

export type Shipping = typeof mockShipping;
