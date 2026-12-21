import type { ShippingOption } from '@/lib/api/schemas/checkout';
import { locations } from './locations';

/**
 * PROVISIONAL — placeholder shipping rates pending Vivimoon's real carrier
 * integration (owner: Vivimoon). Keyed by province; every province offers both
 * options. See lib/api/resources/shipping/mock.ts for the lookup and default fallback.
 */
// Fees in VND, the cart's currency — PROVISIONAL: standard 30.000₫, express 50.000₫.
// etaDays follow the labels in shippingOptionLabels: standard "2-3 ngày", express "1-2 giờ" (1 day at most).
export const shippingRates: Record<string, ShippingOption[]> = Object.fromEntries(
  Object.keys(locations).map((province) => [
    province,
    [
      { id: 'standard', label: 'Standard', fee: 30_000, etaDays: province === 'Hà Nội' ? 3 : 2 },
      { id: 'express', label: 'Express', fee: 50_000, etaDays: 1 },
    ],
  ]),
);

/** Returned for any province not in `shippingRates` above: both options, so an unknown province can still check out. */
export const defaultShippingOptions: ShippingOption[] = [
  { id: 'standard', label: 'Standard', fee: 30_000, etaDays: 3 },
  { id: 'express', label: 'Express', fee: 50_000, etaDays: 1 },
];

/** The Shipping Options the options read lists, in the shopper's language: the lightning one first (#411). */
export const shippingOptionLabels: Record<'vi' | 'en', { id: string; label: string }[]> = {
  vi: [{ id: 'express', label: 'Hoả tốc (1-2 giờ)' }, { id: 'standard', label: 'Thường (2-3 ngày)' }],
  en: [{ id: 'express', label: 'Express (1-2 hours)' }, { id: 'standard', label: 'Standard (2-3 days)' }],
};
