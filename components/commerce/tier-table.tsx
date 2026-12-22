import type { LoyaltyClub, Tier } from '@/lib/api/schemas/loyalty';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { cn } from '@/lib/utils/cn';
import { formatPrice } from '@/lib/utils/format';
import { PageContainer } from '@/components/layout/page-container';
import { TierBadge, TierTag } from '@/components/ui/tier';
import { SwipeRow } from './swipe-row';

type ClubTier = LoyaltyClub['tiers'][number];

/** A tier's cell in the desktop table and its card on a phone, as drawn: the card is one step lighter. */
const fills: Record<Tier, { cell: string; card: string }> = {
  // The frame's grey is #E5E5E5; the kit's `neutral-5` is #E6E6E6.
  thuong: { cell: 'bg-[#e5e5e5]', card: 'bg-neutral-6' },
  vilenser: { cell: 'bg-primary-2', card: 'bg-primary-1' },
  'vip-vilenser': { cell: 'bg-primary-3', card: 'bg-primary-2' },
  'svip-vilenser': { cell: 'bg-primary-5 text-white', card: 'bg-primary-3' },
};

/**
 * "Tất cả hạng thẻ" on the Loyalty Lookup page: what each member tier needs and gives. A table on desktop (`1007:3034`), a
 * swiping row of cards on a phone (`1139:11891`), which alone draws the "(*)" footnote. For one member's own tier use `MemberCard`.
 *
 * @summary All four member tiers side by side: minimum spend, discount and birthday offer.
 */
export function TierTable({ tiers, locale, dict, tierNames }: {
  /** The club read's four tiers, lowest first. */
  tiers: LoyaltyClub['tiers'];
  locale: Locale;
  dict: Dictionary['loyaltyClub']['tiers'];
  tierNames: Dictionary['tiers'];
}) {
  const birthday = ({ birthdayOffer: offer }: ClubTier) =>
    offer.kind === 'percent' ? fill(dict.birthdayPercent, { percent: offer.percent }) : dict.birthdayOffers[offer.kind];
  const rows: { id: string; label: string; note?: string; value: (tier: ClubTier) => string }[] = [
    { id: 'minSpend', label: dict.minSpend, value: (tier) => formatPrice(tier.minSpend, 'VND', locale) },
    { id: 'discount', label: dict.discount, note: dict.discountNote, value: (tier) => `${tier.discountPercent}%` },
    { id: 'birthday', label: dict.birthday, note: dict.birthdayNote, value: birthday },
  ];

  return (
    <section aria-labelledby="club-tiers" className="bg-white py-8 lg:py-20">
      <PageContainer className="flex flex-col gap-4 py-0 md:py-0 lg:gap-10">
        <div className="flex flex-col gap-1 text-center lg:gap-2">
          {/* Desktop fills the title with the frames' `color/ink` #111, which has no token. */}
          <h2 id="club-tiers" className="text-title-24 text-neutral-1 lg:text-title-32 lg:text-[#111]">{dict.title}</h2>
          <p className="text-body-14 text-neutral-2 lg:text-body-16">{dict.subtitle}</p>
        </div>

        {/* Each row is a card of its own, so the rows are flex; the roles keep it a table where a browser drops them with `display`. */}
        <table role="table" aria-labelledby="club-tiers" className="flex flex-col gap-3.5 text-neutral-1 max-lg:hidden">
          <thead role="rowgroup">
            <tr role="row" className="flex items-end gap-2.5 pr-3.5 pl-6">
              <td role="cell" className="w-69 shrink-0 p-0" />
              {tiers.map((tier) => (
                <th key={tier.id} role="columnheader" scope="col" className="flex flex-1 basis-0 flex-col items-center gap-2 p-0 text-body-20">
                  <TierBadge tier={tier.id} label="" />
                  {tierNames[tier.id]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody role="rowgroup" className="flex flex-col gap-3.5">
            {rows.map((row) => (
              <tr key={row.id} role="row" className="flex items-center gap-2.5 rounded-[20px] border border-neutral-6 bg-white py-3 pr-3 pl-6 shadow-card-2">
                <th role="rowheader" scope="row" className="flex w-66 shrink-0 flex-col gap-0.5 p-0 text-left text-body-20">
                  {row.label}
                  {row.note ? <span className="text-body-16 text-neutral-2">{row.note}</span> : null}
                </th>
                {tiers.map((tier) => (
                  <td key={tier.id} role="cell" className={cn('flex min-h-16 flex-1 basis-0 items-center justify-center self-stretch rounded-[12px] p-0 text-center text-body-18', fills[tier.id].cell)}>
                    {row.value(tier)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-col gap-4 lg:hidden">
          <SwipeRow label={dict.title} className="gap-3">
            {tiers.map((tier) => (
              <div key={tier.id} className={cn('flex w-60 shrink-0 snap-start flex-col gap-3 rounded-[16px] p-4', fills[tier.id].card)}>
                <h3 className="flex"><TierTag tier={tier.id}>{tierNames[tier.id]}</TierTag></h3>
                <dl className="flex flex-col gap-3">
                  {rows.map((row) => (
                    <div key={row.id} className="flex flex-col gap-0.5">
                      <dt className="text-body-12 text-neutral-2">{row.label}</dt>
                      <dd className="text-body-16 text-neutral-1">{row.value(tier)}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ))}
          </SwipeRow>
          <p className="text-center text-body-12 text-neutral-3">{dict.footnote}</p>
        </div>
      </PageContainer>
    </section>
  );
}
