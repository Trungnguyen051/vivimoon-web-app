import { z } from 'zod';

/** One balance movement (M3.6, issue #10): points earned (positive) or spent (negative) by an order. */
export const loyaltyEntrySchema = z.object({
  id: z.string(),
  points: z.number().int(),
  description: z.string(),
  orderId: z.string().optional(),
  createdAt: z.string(),
});

/** The four member tiers, lowest first: the one list the schema, the kit's tier art (components/ui/tier.tsx) and the mock read. */
export const TIERS = ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'] as const;
export type Tier = (typeof TIERS)[number];

/** A member tier's id; its name comes from the dictionary. */
export const tierSchema = z.enum(TIERS);

/** What the Account Menu's tier card shows (ADR-0028: the backend decides every value). */
export const loyaltyMemberSchema = z
  .object({
    tier: tierSchema,
    // All four, lowest first: the medal track.
    tiers: z.array(tierSchema).length(tierSchema.options.length),
    // Absent on the top tier: "Cần thêm {remaining} để lên hạng {tier}".
    next: z.object({ tier: tierSchema, remaining: z.number().int().positive() }).optional(),
    // How far the member is from `tier` to `next.tier`, 0 to 1, display-only (ADR-0041): the card's bar. Absent on the top tier, which draws it full.
    progress: z.number().min(0).max(1).optional(),
    // "Bạn đang là …" and this line, on the top tier.
    topTierBenefit: z.string().min(1),
    // A tier the member has just risen to, sent once: "Chúc mừng bạn đã lên hạng …".
    tierUp: tierSchema.optional(),
  })
  .refine(
    (m) =>
      new Set(m.tiers).size === m.tiers.length &&
      m.tiers.includes(m.tier) &&
      m.next?.tier === m.tiers[m.tiers.indexOf(m.tier) + 1] &&
      (m.tierUp === undefined || m.tierUp === m.tier),
    { message: 'tiers are distinct; next is the tier after tier, absent only on the top tier; tierUp is the tier reached' },
  );

export const loyaltyBalanceSchema = z.object({
  balance: z.number().int(),
  // Most recent first.
  history: z.array(loyaltyEntrySchema),
  member: loyaltyMemberSchema,
});

export type LoyaltyEntry = z.infer<typeof loyaltyEntrySchema>;
export type LoyaltyMember = z.infer<typeof loyaltyMemberSchema>;
export type LoyaltyBalance = z.infer<typeof loyaltyBalanceSchema>;
