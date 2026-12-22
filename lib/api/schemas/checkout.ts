import { z } from 'zod';
import { pricedLineSchema } from './cart';

/**
 * Vietnamese addressing, two levels — Tỉnh/Thành phố → Phường/Xã, as names from
 * `GET /api/locations`. Mirrors `lib/checkout/schema.ts`'s form fields; this is the wire
 * shape consumed by `/api/shipping/quote` and folded into `/api/cart/price`.
 */

export const addressSchema = z.object({
  recipient: z.string().min(1),
  phone: z.string().min(1),
  line1: z.string().min(1),
  ward: z.string().min(1),
  province: z.string().min(1),
});

/** `GET /api/checkout`: what a member's checkout starts with. The backend picks the Address; the page only fills it in (ADR 0038, 0041). */
export const checkoutReadSchema = z.object({
  address: addressSchema.extend({ email: z.string().email().optional() }).optional(),
});

/** One selectable shipping option returned by a quote. */
export const shippingOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string(),
  fee: z.number().int().nonnegative(),
  etaDays: z.number().int().positive(),
});

/** One Shipping Option as the shipping module's options read lists it: id and label in the shopper's language, no fee. */
export const shippingOptionLabelSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
});

/**
 * POST /api/shipping/quote body. `lines` is carried alongside the address so
 * the interface matches a real weight/volume-aware carrier API later — the
 * mock quote only keys off `address.province` today.
 */
export const shippingQuoteRequestSchema = z.object({
  address: addressSchema,
  lines: z.array(pricedLineSchema).min(1),
});

export const shippingQuoteResponseSchema = z.array(shippingOptionSchema);

export type Address = z.infer<typeof addressSchema>;
export type CheckoutRead = z.infer<typeof checkoutReadSchema>;
export type ShippingOptionLabel = z.infer<typeof shippingOptionLabelSchema>;
export type ShippingOption = z.infer<typeof shippingOptionSchema>;
export type ShippingQuoteRequest = z.infer<typeof shippingQuoteRequestSchema>;
