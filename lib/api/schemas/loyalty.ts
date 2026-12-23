import { z } from 'zod';
import { phoneSchema } from './auth';
import { localizedTextSchema, uniqueIds } from './editorial';

/** The four member tiers, lowest first: the one list the schema, the kit's tier art (components/ui/tier.tsx) and the mock read. */
export const TIERS = ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'] as const;
export type Tier = (typeof TIERS)[number];

/** A member tier's id; its name comes from the dictionary. */
export const tierSchema = z.enum(TIERS);

/** The four tiers are distinct, the holder's is one of them, and `next` is the one after it: absent only on the top tier. */
const climbs = (tiers: Tier[], tier: Tier, next: Tier | undefined) =>
  new Set(tiers).size === tiers.length && tiers.includes(tier) && next === tiers[tiers.indexOf(tier) + 1];

/** A list of the four tiers with the spend each starts at: the one order they come in, each above the one before. */
const tiersRise = (tiers: { id: Tier; minSpend: number }[]) => tiers.every((t, i) => t.id === TIERS[i] && (i === 0 || t.minSpend > tiers[i - 1].minSpend));
const TIERS_RISE = { message: 'the four tiers in order, each starting above the one before' };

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
    (m) => climbs(m.tiers, m.tier, m.next?.tier) && (m.tierUp === undefined || m.tierUp === m.tier),
    { message: 'tiers are distinct; next is the tier after tier, absent only on the top tier; tierUp is the tier reached' },
  );

export const loyaltyReadSchema = z.object({
  member: loyaltyMemberSchema,
});

/** A Loyalty Lookup: the phone, and the unlock its code gave. The session's own phone needs none. */
export const loyaltyLookupRequestSchema = z.object({ phone: phoneSchema, lookupToken: z.string().min(1).optional() });

/** What a Loyalty Lookup answers about one phone. The backend decides every value; an optional field left out is hidden. */
export const loyaltyLookupSchema = z
  .object({
    phone: z.string().min(1),
    name: z.string().min(1).optional(),
    /** What the greeting calls the holder ("Minh Anh"); without it the full name is used. */
    shortName: z.string().min(1).optional(),
    /** The month of the first delivered order, "2025-03". */
    memberSince: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/).optional(),
    tier: tierSchema,
    /** All four, lowest first, with the spend each starts at. */
    tiers: z.array(z.object({ id: tierSchema, minSpend: z.number().int().nonnegative() })).length(tierSchema.options.length).refine(tiersRise, TIERS_RISE),
    totalSpend: z.number().int().nonnegative(),
    /** When these figures were read. */
    updatedAt: z.string().datetime(),
    /** Absent on the top tier: "Còn {remaining} nữa để lên {tier} — {benefit}". */
    next: z.object({ tier: tierSchema, remaining: z.number().int().positive(), benefit: localizedTextSchema }).optional(),
    /** How far the phone is from `tier` to `next.tier`, 0 to 1, display-only (ADR-0041). Absent on the top tier. */
    progress: z.number().min(0).max(1).optional(),
    /** The top tier's own line, on the top tier. */
    topTierBenefit: localizedTextSchema.optional(),
  })
  .refine(
    (l) => climbs(l.tiers.map((t) => t.id), l.tier, l.next?.tier) && (l.next ? l.topTierBenefit : l.progress) === undefined,
    { message: 'tiers are distinct; next is the tier after tier, absent only on the top tier; progress goes with next, topTierBenefit with the top tier' },
  );

/** What a tier gives in the birthday month, for one pair of 6-month lenses: the store's general offer, a share off, or the pair free. */
const birthdayOfferSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('general') }),
  z.object({ kind: z.literal('percent'), percent: z.number().int().min(1).max(99) }),
  z.object({ kind: z.literal('free') }),
]);

/** The member club's content on the Loyalty Lookup page: the tier table, the moments, the testimonials and the FAQ. An empty list leaves its section out. */
export const loyaltyClubSchema = z.object({
  /** All four, lowest first. */
  tiers: z
    .array(
      z.object({
        id: tierSchema,
        minSpend: z.number().int().nonnegative(),
        /** Off every order. */
        discountPercent: z.number().int().min(0).max(100),
        birthdayOffer: birthdayOfferSchema,
      }),
    )
    .length(tierSchema.options.length)
    .refine(tiersRise, TIERS_RISE),
  /** Tiles in the order shown, at most the drawn four: they share one row on desktop. One with no picture is drawn grey. */
  moments: z.array(z.object({ id: z.string().min(1), image: z.string().min(1).optional(), caption: localizedTextSchema })).max(4).refine(uniqueIds, 'moment ids repeat'),
  /** Members' words, without quotation marks: the page adds them. */
  testimonials: z
    .array(z.object({ id: z.string().min(1), name: z.string().min(1), avatar: z.string().min(1), tier: tierSchema, quote: localizedTextSchema }))
    .refine(uniqueIds, 'testimonial ids repeat'),
  faq: z.array(z.object({ id: z.string().min(1), question: localizedTextSchema, answer: localizedTextSchema })).refine(uniqueIds, 'question ids repeat'),
});

export type LoyaltyClub = z.infer<typeof loyaltyClubSchema>;
export type LoyaltyLookupRequest = z.infer<typeof loyaltyLookupRequestSchema>;
export type LoyaltyLookup = z.infer<typeof loyaltyLookupSchema>;
export type LoyaltyMember = z.infer<typeof loyaltyMemberSchema>;
export type LoyaltyRead = z.infer<typeof loyaltyReadSchema>;
