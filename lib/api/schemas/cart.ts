import { z } from 'zod';
import { currencySchema, replacementScheduleSchema } from './catalog';
import { walletTabRecord } from '@/lib/vouchers/wallet';
import { lineRxSchema, purchaseUnitSchema, refineUnitMatchesRx } from './rx';

/** The most units one line may carry — in a cart, a price request, or an order. */
export const MAX_LINE_QUANTITY = 99;

/**
 * The lens product id whose Bundle this line was added through, as one complete
 * set (GLOSSARY.md "Bundle"). Absent on lines added any other way.
 */
const bundleTagSchema = z.string().min(1).optional();

/**
 * A line in the shopper's cart.
 *
 * `lineKey` is the line's identity, derived from `variantId` + `rx` (spec §7)
 * by lib/cart/line-key.ts. The same variant at two different powers, or bought
 * singly versus as a pair, is two lines, so `variantId` alone is NOT the
 * identity. `quantity` counts Purchase Units (ADR-0023).
 *
 * `unitPrice` is a per-unit display/analytics snapshot only. Money is
 * server-owned: totals come from POST /api/cart/price, and nothing on the
 * client multiplies this field by quantity.
 */
export const cartLineSchema = z.object({
  lineKey: z.string().min(1),
  // Which adding to the cart this line is: the key only names the lens and its powers (#651). Absent from a line saved before it existed.
  addId: z.string().optional(),
  // How many of this adding paid orders have already taken out of the cart. Absent = none.
  boughtCount: z.number().int().nonnegative().optional(),
  productId: z.string(),
  variantId: z.string(),
  name: z.string(),
  sku: z.string(),
  color: z.string().optional(),
  unitPrice: z.number().int().nonnegative(),
  currency: currencySchema,
  quantity: z.number().int().positive().max(MAX_LINE_QUANTITY),
  image: z.string().optional(),
  // An accessory's variant option, e.g. '120ml' — what its line summary shows.
  variantLabel: z.string().optional(),
  purchaseUnit: purchaseUnitSchema.optional(),
  rx: lineRxSchema.optional(),
  bundle: bundleTagSchema,
  // A lens's Dòng lens (by material, lib/products/lens-line.ts) and replacement, so every cart
  // surface titles it "Sandkiss · Khoá ẩm 1 tháng" (Figma 57:807), as the PLP card labels it.
  lensLine: z.enum(['moisture', 'breathable']).optional(),
  replacement: replacementScheduleSchema.optional(),
}).superRefine(refineUnitMatchesRx);

export const cartStateSchema = z.object({
  lines: z.array(cartLineSchema),
  // Keys of the lines the shopper unticked: they stay in the cart but are not priced or checked out. Absent = all ticked.
  unticked: z.array(z.string()).optional(),
});

export type CartLine = z.infer<typeof cartLineSchema>;
export type CartState = z.infer<typeof cartStateSchema>;

// ---------------------------------------------------------------------------
// Pricing & vouchers (spec §6, §7) — POST /api/cart/price
// ---------------------------------------------------------------------------

export const voucherTypeSchema = z.enum(['percent', 'fixed', 'shipping']);
export const voucherStatusSchema = z.enum(['active', 'used', 'expired']);

/**
 * A promotional voucher (spec §6). In M2 the shopper never enters a code —
 * `POST /api/cart/price` auto-selects the best applicable one (see
 * lib/api/resources/pricing/mock.ts). `value` is whole units: percentage
 * points for `percent`, whole currency for `fixed`/`shipping`.
 */
export const voucherSchema = z
  .object({
    code: z.string().min(1),
    title: z.string(),
    description: z.string(),
    type: voucherTypeSchema,
    value: z.number().int().nonnegative(),
    minSpend: z.number().int().nonnegative().optional(),
    expiresAt: z.string(),
    status: voucherStatusSchema,
    /** Eligible only for a signed-in shopper (spec §9 guest→member merge). Omitted/false means open to guests too. */
    memberOnly: z.boolean().optional(),
    /** Whether the cart can use it now; absent reads as usable. */
    usable: z.boolean().optional(),
    /** When only spend is missing, the amount still needed to use it. */
    missing: z.number().int().positive().optional(),
    // The wallet's display-only extras (ADR 0041; `GET /api/vouchers`). None changes what the cart can do with the voucher.
    /** Whole days left, sent when the voucher is close to expiry (the design writes 3 days; the backend decides where "close" starts, so the page does not derive it from `expiresAt`). */
    daysLeft: z.number().int().positive().optional(),
    /** The lines of the "Điều kiện voucher" pop-up, wherever it opens; the pricing response may send them too. */
    terms: z.array(z.string().min(1)).refine((lines) => new Set(lines).size === lines.length, 'a terms line appears once').optional(),
    /** For a used voucher: the order it went to. */
    usedOn: z.object({ orderId: z.string().min(1), orderCode: z.string().min(1), usedAt: z.string().datetime() }).optional(),
  })
  .superRefine((v, ctx) => {
    if (v.type === 'percent' && v.value > 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['value'],
        message: 'a percent voucher value cannot exceed 100',
      });
    }
    // An amount still missing only means something for a voucher that cannot be used yet.
    if (v.missing !== undefined && v.usable !== false) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, path: ['missing'], message: 'a voucher with an amount missing must have usable: false' });
    }
  });

const walletCount = z.number().int().nonnegative();
/** `GET /api/vouchers?tab=` (spec #425): the tab's vouchers in the backend's order, and a count for every tab. */
export const walletSchema = z.object({
  vouchers: z.array(voucherSchema),
  counts: z.object(walletTabRecord(() => walletCount)),
});

/**
 * One line of the pricing request body. Deliberately narrow: `variantId`,
 * `purchaseUnit` and `quantity` are all that determine money, and the price
 * is resolved server-side against the catalogue — nothing here lets a client name its
 * own price. `lineKey` is an opaque passthrough so the response can be
 * matched back to the shopper's cart lines.
 */
export const priceLineInputSchema = z.object({
  lineKey: z.string().min(1),
  variantId: z.string().min(1),
  purchaseUnit: purchaseUnitSchema.optional(),
  rx: lineRxSchema.optional(),
  quantity: z.number().int().positive().max(MAX_LINE_QUANTITY),
  bundle: bundleTagSchema,
}).superRefine(refineUnitMatchesRx);

/**
 * An address to quote shipping for, resolved against the `shipping`
 * resource's own quote for `province` (Task 8) — `optionId`
 * alone is never trusted; the server looks up `province` again
 * and takes that quote's `fee`, never a number the client sent. `optionId`
 * itself is optional: omitting it (checkout's price preview, and order
 * placement, M5.4 issue #21) auto-selects the cheapest quoted option,
 * since M2 never shipped a delivery-method picker for the shopper to
 * choose one with.
 */
export const shippingSelectionSchema = z.object({
  province: z.string().min(1),
  optionId: z.string().min(1).optional(),
});

/** The most characters a voucher code has: a longer one is refused with the whole request, so no box may send it. */
export const VOUCHER_CODE_MAX = 40;

export const priceCartRequestSchema = z.object({
  lines: z.array(priceLineInputSchema).min(1),
  shipping: shippingSelectionSchema.optional(),
  // The Voucher the shopper picked or typed. Absent = the best valid one (GLOSSARY.md "Voucher").
  voucherCode: z.string().trim().min(1).max(VOUCHER_CODE_MAX).optional(),
});

/** `POST /api/vouchers` (spec #425): the code to save into the wallet, trimmed and uppercased, 1 to 40 characters. */
export const voucherSaveSchema = z.object({ code: z.string().trim().toUpperCase().min(1).max(VOUCHER_CODE_MAX) });

/** Why a requested voucher code did not apply. The rest of the price is unaffected. */
export const voucherErrorSchema = z.object({
  code: z.string(),
  reason: z.enum(['unknown', 'expired', 'memberOnly', 'minSpend']),
});

export const pricedLineSchema = z.object({
  lineKey: z.string(),
  variantId: z.string(),
  quantity: z.number().int().positive().max(MAX_LINE_QUANTITY),
  unitPrice: z.number().int().nonnegative(),
  lineTotal: z.number().int().nonnegative(),
  currency: currencySchema,
  /** The line's "-28%" pill, worked out by the backend; absent shows none (spec #399). */
  discountPercent: z.number().int().min(1).max(99).optional(),
});

/**
 * A requested line that cannot be priced (ADR-0012): with no `reason` its
 * `variantId` names a variant that no longer exists; `needsRx` is a lens still
 * sold whose line carries no power, which the shopper can put right. Carries no
 * money: an unavailable line is excluded from every total, so there is nothing
 * else to report but its identity.
 */
export const unavailableLineSchema = z.object({
  lineKey: z.string(),
  variantId: z.string(),
  reason: z.enum(['needsRx']).optional(),
});

/** What the Freeship bar draws: the threshold and the amount still missing, both positive. */
export const freeShippingSchema = z
  .object({
    threshold: z.number().int().positive(),
    missing: z.number().int().positive(),
  })
  .refine((f) => f.missing <= f.threshold, { path: ['missing'], message: 'the amount missing cannot exceed the threshold' });

/**
 * A Gift (GLOSSARY.md): an item the order gets at 0₫, by a Spend Tier or by
 * containing a particular Product (`forProductId`). Never a Cart Line.
 */
export const giftLineSchema = z.object({
  productId: z.string(),
  variantId: z.string(),
  name: z.string(),
  image: z.string().optional(),
  description: z.string().optional(),
  quantity: z.number().int().positive(),
  lineTotal: z.literal(0),
  reason: z.enum(['spendTier', 'product']),
  forProductId: z.string().optional(),
});

/**
 * Response of POST /api/cart/price. `shipping` is always `0` until Task 8
 * quotes it against a real address — no address exists yet in M2. The field
 * is present and typed from day one regardless, so Task 7's cart summary
 * component is never written against a shape that changes under it later.
 *
 * `lines` and `unavailableLines` partition the request's lines: every
 * requested line appears in exactly one of them (ADR-0012). A pricing
 * response is therefore never silently short — a caller that ignores
 * `unavailableLines` is visibly missing lines it asked about, rather than
 * quietly being handed a smaller cart.
 */
export const pricedCartSchema = z.object({
  lines: z.array(pricedLineSchema),
  unavailableLines: z.array(unavailableLineSchema),
  subtotal: z.number().int().nonnegative(),
  // What complete Bundles in the request save off `subtotal`. Absent reads as 0.
  bundleSaving: z.number().int().nonnegative().optional(),
  // `subtotal - bundleSaving`, so the Bundle block never does money arithmetic (ADR-0003). Absent reads as `subtotal`.
  bundledSubtotal: z.number().int().nonnegative().optional(),
  discount: z.number().int().nonnegative(),
  appliedVouchers: z.array(voucherSchema),
  // Every currently valid Voucher, for the cart's radio list. Absent reads as none.
  vouchers: z.array(voucherSchema).optional(),
  // Present when the request's `voucherCode` was refused; the best Voucher applies instead.
  voucherError: voucherErrorSchema.optional(),
  // What comes off `subtotal` that is not the Voucher (Bundle saving + Spend Tier discount): the sheet's "Giảm giá sản phẩm". Absent reads as 0.
  productDiscount: z.number().int().nonnegative().optional(),
  // Bundle saving + voucher discount + tier discount: "Tiết kiệm X". Absent reads as 0.
  saved: z.number().int().nonnegative().optional(),
  // The free-shipping threshold and what the cart still needs to reach it. Present only while not reached.
  freeShipping: freeShippingSchema.optional(),
  gifts: z.array(giftLineSchema).optional(),
  shipping: z.number().int().nonnegative(),
  // Id of the shipping option `shipping` was charged for; absent when no
  // address was given to quote against.
  shippingMethod: z.string().optional(),
  // That option's quoted delivery time, in days.
  shippingEtaDays: z.number().int().positive().optional(),
  total: z.number().int().nonnegative(),
  // Absent only when NO line could be priced: currency is read off the
  // catalogue variants, so a cart with nothing priceable has no currency to
  // report rather than a zero in some arbitrary one. Every total is 0 in
  // that case, and the UI shows the unavailable lines instead of a price.
  currency: currencySchema.optional(),
});

export type VoucherStatus = z.infer<typeof voucherStatusSchema>;
export type Voucher = z.infer<typeof voucherSchema>;
export type Wallet = z.infer<typeof walletSchema>;
export type PriceCartRequest = z.infer<typeof priceCartRequestSchema>;
export type PricedLine = z.infer<typeof pricedLineSchema>;
export type UnavailableLine = z.infer<typeof unavailableLineSchema>;
export type PricedCart = z.infer<typeof pricedCartSchema>;
export type GiftLine = z.infer<typeof giftLineSchema>;
export type FreeShipping = z.infer<typeof freeShippingSchema>;
export type VoucherError = z.infer<typeof voucherErrorSchema>;
