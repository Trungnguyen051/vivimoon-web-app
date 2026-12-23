import { faqEntries, guides, policies } from '@/content/mock';
import type { FaqEntry, Guide, GuideFeedback, Policy } from '@/lib/api/schemas/support';

/*
 * Votes live for the life of the process. No store, no file, no dedup — see
 * `recordGuideFeedback`.
 *
 * Capped, because "no dedup" removes the only natural bound on this array and the
 * endpoint behind it needs no session. Uncapped, a loop of POSTs against a
 * long-running server grows the heap until the process dies. The cap discards the
 * oldest, which costs nothing: nothing reads these, and an upstream with a real store
 * replaces the whole mechanism.
 */
const MAX_VOTES = 1_000;
const guideFeedback: GuideFeedback[] = [];

/** Reached from the footer only: the hub draws no card for them (ADR-0032). */
const FOOTER_ONLY: Policy['name'][] = ['promotions', 'complaints'];

export const mockSupport = {
  /** Every FAQ Entry, in the order the hub shows them. */
  async listFaqEntries(): Promise<FaqEntry[]> {
    return [...faqEntries];
  },

  async listGuides(): Promise<Guide[]> {
    return [...guides];
  },

  async getGuideBySlug(slug: string): Promise<Guide | null> {
    return guides.find((guide) => guide.slug === slug) ?? null;
  },

  /** The Policies the Support hub shows a card for, in its order: the six drawn (`1330:72982`). */
  async listHubPolicies(): Promise<Policy[]> {
    return policies.filter((policy) => !FOOTER_ONLY.includes(policy.name));
  },

  /** One of the eight Policies, or `null` for any other name: the name comes from the address. */
  async getPolicyByName(name: string): Promise<Policy | null> {
    return policies.find((policy) => policy.name === name) ?? null;
  },

  /**
   * Records a vote in memory and answers that it landed.
   *
   * In memory and nowhere else: the point is that the seam is real, so an upstream can
   * replace this without the page changing. It does not survive a restart and has no
   * reader — there is no tally surface, because what to do with the signal is a product
   * decision nobody has made. What it must not do is pretend: a button that reports
   * success without recording anything is worse than no button.
   */
  async recordGuideFeedback(feedback: GuideFeedback): Promise<GuideFeedback> {
    guideFeedback.push(feedback);
    if (guideFeedback.length > MAX_VOTES) guideFeedback.splice(0, guideFeedback.length - MAX_VOTES);
    return feedback;
  },
};

export type Support = typeof mockSupport;

/**
 * Mock-only, beside the resource rather than on it — the same shape as
 * `resetMockFavoritesState` and `resetMockLoyaltyState`.
 *
 * Kept off the `Support` contract deliberately: a method there would be mandatory for
 * any future upstream adapter, so whoever writes `upstream.ts` would have to invent a
 * `GET /guide-feedback` — or a stub that lies — purely to satisfy a type that exists
 * for a test. The ticket is explicit that no read surface has been decided on.
 */
export function readMockGuideFeedback(): GuideFeedback[] {
  return [...guideFeedback];
}

/** Votes otherwise leak between test files sharing a Vitest worker. */
export function resetMockGuideFeedbackState(): void {
  guideFeedback.length = 0;
}
