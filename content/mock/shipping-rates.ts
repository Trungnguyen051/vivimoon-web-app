import type { ShippingOption } from '@/lib/api/schemas/checkout';
import { locations } from './locations';

/**
 * PROVISIONAL — placeholder shipping rates pending Vivimoon's real carrier
 * integration (owner: Vivimoon). Keyed by province; every province offers both
 * options. See lib/api/resources/shipping/mock.ts for the lookup and default fallback.
 */
// Fees in VND, the cart's currency — PROVISIONAL: standard 30.000₫, express 50.000₫.
export const shippingRates: Record<string, ShippingOption[]> = Object.fromEntries(
  Object.keys(locations).map((province) => [
    province,
    [
      { id: 'standard', label: 'Standard', fee: 30_000, etaDays: province === 'Hà Nội' ? 3 : 2 },
      { id: 'express', label: 'Express', fee: 50_000, etaDays: 1 },
    ],
  ]),
);

/** Returned for any province not in `shippingRates` above. */
export const defaultShippingOptions: ShippingOption[] = [
  { id: 'standard', label: 'Standard', fee: 30_000, etaDays: 5 },
];
