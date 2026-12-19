'use client';
import { apiRequest } from '@/lib/api/client';
import type { LoyaltyBalance } from '@/lib/api/schemas/loyalty';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { showToast } from '@/features/toast/toast-store';

/**
 * The signed-in loyalty read, for every screen that makes it, which also shows the tier-up toast. The first read after a tier rise
 * carries the notice and spends it (#347), so whichever screen reads first shows the toast.
 */
export async function readLoyaltyAndAnnounce(dict: Pick<Dictionary, 'accountMenu' | 'tiers'>) {
  const result = await apiRequest<LoyaltyBalance>('/api/loyalty');
  const tierUp = result.ok ? result.data.member.tierUp : undefined;
  if (tierUp) showToast('success', fill(dict.accountMenu.tierUp, { tier: dict.tiers[tierUp] }));
  return result;
}
