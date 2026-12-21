import { shippingRates, defaultShippingOptions } from '@/content/mock';
import type { ShippingOption } from '@/lib/api/schemas/checkout';

/** Thrown by the mock so the route handler can map it to an envelope. */
export class ShippingError extends Error {
  constructor(message: string, readonly code: 'not_found' | 'validation_failed') {
    super(message);
    this.name = 'ShippingError';
  }
}

export const mockShipping = {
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
