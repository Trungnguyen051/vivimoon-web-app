'use client';
import { useEffect } from 'react';
import { apiRequest } from '@/lib/api/client';
import type { LoyaltyBalance, Tier } from '@/lib/api/schemas/loyalty';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { showToast } from '@/features/toast/toast-store';

/** The words the tier-up toast needs. */
type TierUpDict = { accountMenu: Pick<Dictionary['accountMenu'], 'tierUp'>; tiers: Dictionary['tiers'] };

const announce = (dict: TierUpDict, tier: Tier) => showToast('success', fill(dict.accountMenu.tierUp, { tier: dict.tiers[tier] }));

/**
 * The signed-in loyalty read, for every screen that makes it, which also shows the tier-up toast. The first read after a tier rise
 * carries the notice and spends it (#347), so whichever screen reads first shows the toast.
 */
export async function readLoyaltyAndAnnounce(dict: TierUpDict) {
  const result = await apiRequest<LoyaltyBalance>('/api/loyalty');
  if (result.ok && result.data.member.tierUp) announce(dict, result.data.member.tierUp);
  return result;
}

// shortcut: one notice per tier per tab, so a page restored by Back (or StrictMode's second effect)
// does not repeat it; a member who falls and rises to the same tier again in one tab is not told twice.
let announcedHere: Tier | undefined;

/**
 * @summary Shows the tier-up toast for a loyalty read made on the server, which spent the notice; a read in the browser goes through `readLoyaltyAndAnnounce` instead.
 *
 * Renders nothing; announces each new `tier` it gets, on mount and when a `router.refresh()` brings the read that spent the notice
 * (signing in from the account pop-up, a cancel, a sign-out), once per tier per tab.
 */
export function AnnounceTierUp({ dict, tier }: { dict: TierUpDict; /** The read's `member.tierUp`: absent, nothing shows. */ tier?: Tier }) {
  useEffect(() => {
    if (!tier || tier === announcedHere) return;
    announcedHere = tier;
    announce(dict, tier);
  }, [dict, tier]);
  return null;
}
