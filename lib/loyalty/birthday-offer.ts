import type { LoyaltyClub } from '@/lib/api/schemas/loyalty';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

/** A tier's birthday offer in words: "Giảm 20%", "Miễn phí", "Theo chương trình chung". */
export function birthdayOfferText(
  offer: LoyaltyClub['tiers'][number]['birthdayOffer'],
  dict: Pick<Dictionary['loyaltyClub']['tiers'], 'birthdayPercent' | 'birthdayOffers'>,
): string {
  return offer.kind === 'percent' ? fill(dict.birthdayPercent, { percent: offer.percent }) : dict.birthdayOffers[offer.kind];
}
