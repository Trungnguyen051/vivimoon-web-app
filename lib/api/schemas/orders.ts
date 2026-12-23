import { z } from 'zod';
import { ORDER_STATUSES } from '@/lib/orders/statuses';
import { tabRecord } from '@/lib/orders/display-status';
import { giftLineSchema, priceCartRequestSchema, priceLineInputSchema, pricedLineSchema, pricedCartSchema } from './cart';
import { currencySchema } from './catalog';
import { lineRxSchema, purchaseUnitSchema } from './rx';
import { isPhone } from './auth';
import { addressSchema } from './checkout';
import { paymentIntentSchema, paymentMethodTypeSchema, paymentStatusSchema } from './payments';

export const orderStatusSchema = z.enum(ORDER_STATUSES);

/** What an order lets its owner do (ADR 0039, GLOSSARY "Order Action"). `review` is not one: writing Reviews is retired. */
export const orderActionSchema = z.enum(['cancel', 'received', 'return', 'buy-again']);
export type OrderAction = z.infer<typeof orderActionSchema>;

/** Why a member cancels (spec #425, frames `1295:28995`, `1355:25985`), in the order the pop-up draws them; the pop-up's words are the dictionary's. */
export const CANCEL_REASONS = ['change-product', 'change-address', 'duplicate', 'better-price', 'other'] as const;
export type CancelReason = (typeof CANCEL_REASONS)[number];
/** The most characters the note of "Lý do khác" holds. */
export const CANCEL_NOTE_MAX = 200;

/** `POST /api/orders/{id}/cancel`: a reason, and a trimmed note of 1 to 200 characters that `other` requires and no other reason carries. */
export const cancelRequestSchema = z
  .object({ reason: z.enum(CANCEL_REASONS), note: z.string().trim().min(1).max(CANCEL_NOTE_MAX).optional() })
  .refine((r) => (r.reason === 'other') === (r.note !== undefined), {
    message: 'A note goes with the reason "other", and only with it',
    path: ['note'],
  });
export type CancelRequest = z.infer<typeof cancelRequestSchema>;

/** Where the order confirmation goes (ADR-0025). Only the order read still carries it: the request no longer sends one (#411), and the success ticket drops the field. */
export const notificationChannelSchema = z.enum(['zalo', 'sms', 'email']);

export const placeOrderRequestSchema = z.object({
  lines: z.array(priceLineInputSchema).min(1),
  address: addressSchema,
  // The phone this order's total counts toward once it is delivered (ADR-0044).
  loyaltyPhone: z.string().refine(isPhone, 'Enter a valid Vietnamese phone number'),
  // The Shipping Option the shopper picked, from the shipping module's options read.
  shippingOptionId: z.string().min(1),
  email: z.string().email().optional(),
  note: z.string().trim().max(500).optional(),
  paymentMethod: paymentMethodTypeSchema,
  // The Voucher picked in the cart, priced exactly as the preview was; a refused one falls back to the best.
  voucherCode: priceCartRequestSchema.shape.voucherCode,
});

/** `CartLine` + resolved Rx (spec §6) — price fields are the server's, never the client's. */
export const orderLineSchema = pricedLineSchema.extend({
  // Absent on older orders: a lens line without one was a pair (ADR-0023).
  purchaseUnit: purchaseUnitSchema.optional(),
  rx: lineRxSchema.optional(),
  // An accessory's variant option at placement, e.g. '120ml'.
  variantLabel: z.string().optional(),
  // The variant's compare-at price as it stood when the order was placed —
  // only when it was above what was charged — so a past order never quotes
  // today's catalogue.
  compareAtUnitPrice: z.number().int().nonnegative().optional(),
});

export const loyaltyCardSchema = z.object({ title: z.string().min(1), body: z.string().min(1) });
export type LoyaltyCard = z.infer<typeof loyaltyCardSchema>;

export const orderSchema = z.object({
  id: z.string(),
  // Random, not sequential — spec §10 designs against order-code enumeration.
  code: z.string(),
  status: orderStatusSchema,
  // The Order Actions the backend allows now; the pages draw these and hold no status rule (ADR 0039).
  actions: z.array(orderActionSchema),
  placedAt: z.string(),
  lines: z.array(orderLineSchema),
  // A placed order has no unavailable lines — placement refuses while any
  // exist (ADR-0012) — so the field is dropped rather than carried as an
  // always-empty array, and `currency` is narrowed back to required: an
  // order that priced nothing cannot exist.
  totals: pricedCartSchema
    .omit({ lines: true, unavailableLines: true, shippingMethod: true, shippingEtaDays: true })
    .extend({ currency: currencySchema }),
  // What the order gets at 0₫ (GLOSSARY.md "Gift"), as pricing reported it at placement.
  gifts: z.array(giftLineSchema).optional(),
  address: addressSchema,
  // Id of the shipping option charged at placement (localized for display);
  // optional so upstream and older orders without one stay valid ("—").
  shippingMethod: z.string().optional(),
  // The carrier's own waybill number — set once the order ships.
  carrierTrackingCode: z.string().optional(),
  // Display only (ADR 0041): the sales channel's text, "Website"; the detail draws it as "Nền tảng" on a phone. Stays on the public order.
  salesChannel: z.string().optional(),
  // COD has no intent; QR carries the QR one, e-wallet the redirect one (ADR-0025).
  payment: z.object({
    method: paymentMethodTypeSchema,
    status: paymentStatusSchema,
    intent: paymentIntentSchema.optional(),
    // When an expired QR was replaced by a new one; its hold runs from here, not `placedAt` (#205).
    renewedAt: z.string().optional(),
  }),
  // Display only (ADR 0041): the success page draws it and derives nothing. Written by the backend in the shopper's language.
  loyaltyCard: loyaltyCardSchema.optional(),
  note: z.string().optional(),
  // A logged-in shopper's order attaches their user id; a guest's carries the
  // email they gave, if any (optional since ADR-0025).
  userId: z.string().optional(),
  guestEmail: z.string().email().optional(),
});

/**
 * What Order Lookup returns (ADR-0022): the order minus who owns it, how it was
 * paid and the actions it allows its owner: the tracking result draws none (ADR 0039).
 * Someone who typed the Carrier Tracking Code and is not the owner gets a masked read of
 * the same shape: name, phone and Order Code are masked strings to draw as sent, and the
 * street, the ward, the note and every line's `rx` are absent.
 */
export const publicOrderSchema = orderSchema.omit({ actions: true, userId: true, guestEmail: true, payment: true, loyaltyCard: true }).extend({
  // Absent from a masked read, which carries the province only.
  address: addressSchema.partial({ line1: true, ward: true }),
  // Display only (ADR 0041): ticks "Đã thanh toán" on a phone's timeline. Absent reads as not paid.
  paid: z.boolean().optional(),
  // Whether the session's member owns the order, worked out by the backend: the result's button to the order's full page.
  ownedByViewer: z.boolean(),
});
export type PublicOrder = z.infer<typeof publicOrderSchema>;

/**
 * What the QR transfer page reads by Order Code (#205): the order minus its owner and
 * email. Unlike Order Lookup it keeps `payment`, the page's whole subject; an intent's
 * `qrCode` and status say nothing about who placed the order.
 */
export const paymentOrderSchema = orderSchema.omit({ actions: true, userId: true, guestEmail: true });
export type PaymentOrder = z.infer<typeof paymentOrderSchema>;

/** What the QR page can do to its order's payment (#205): "Chuyển khoản thành công", a new code, "Huỷ đơn hàng" (#411). */
export const paymentActionSchema = z.enum(['confirm', 'renew', 'cancel']);
export type PaymentAction = z.infer<typeof paymentActionSchema>;

/** `GET /api/orders?status=&page=` (spec #425): one page of the member's orders, newest first, and a count for every tab. */
const tabCount = z.number().int().nonnegative();
export const orderListSchema = z.object({
  orders: z.array(orderSchema),
  /** The page returned: the one asked for, held within `1..pageCount`. */
  page: z.number().int().min(1),
  pageCount: z.number().int().min(1),
  counts: z.object(tabRecord(() => tabCount)),
});
export type OrderList = z.infer<typeof orderListSchema>;

/** An order as the mock keeps it: the actions are worked out on every read from its status, never stored. */
export type StoredOrder = Omit<Order, 'actions'>;

export type NotificationChannel = z.infer<typeof notificationChannelSchema>;
export type PlaceOrderRequest = z.infer<typeof placeOrderRequestSchema>;
export type OrderLine = z.infer<typeof orderLineSchema>;
export type Order = z.infer<typeof orderSchema>;

/**
 * Order Lookup input (ADR-0022): trimmed, one leading `#` dropped (the page's
 * placeholder shows a code with a `#`), uppercased. A Carrier Tracking Code is
 * read the same way. Empty means no code.
 */
export function normalizeOrderCode(raw: string): string {
  return raw.trim().replace(/^#/, '').trim().toUpperCase();
}
