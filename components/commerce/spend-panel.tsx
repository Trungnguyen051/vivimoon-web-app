import type { CSSProperties } from 'react';
import { Star04 } from '@untitledui/icons';
import type { LoyaltyLookup, Tier } from '@/lib/api/schemas/loyalty';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { TierBadge } from '@/components/ui/tier';
import { cn } from '@/lib/utils/cn';
import { formatPrice } from '@/lib/utils/format';

/**
 * Where each frame draws a tier's medal and words, and where the bar ends (in %) for a holder who has just reached the tier. The
 * phone's places (of 309px, `1493:66219`) hold until the track has room for the desktop's (of 632px, `1007:3372`), whose first two
 * names need 610px. Drawn places, not shares worked out from the minimum spends. The phone's bar ends at the middle of the
 * medals, so its dot is behind one; the desktop's runs from edge to edge.
 */
const PLACES: Record<Tier, { medal: string; words: string; start: { phone: number; desktop: number } }> = {
  thuong: { medal: 'left-0', words: 'left-0', start: { phone: 5.18, desktop: 0 } },
  vilenser: {
    medal: 'left-[30.42%] -translate-x-1/2 @min-[610px]:left-[14.87%]',
    words: 'left-[30.68%] -translate-x-1/2 text-center @min-[610px]:left-[15%]',
    start: { phone: 30.42, desktop: 15 },
  },
  'vip-vilenser': {
    medal: 'left-[57.61%] -translate-x-1/2 @min-[610px]:left-1/2',
    words: 'left-[58.59%] -translate-x-1/2 text-center @min-[610px]:left-[50.08%]',
    start: { phone: 57.61, desktop: 50 },
  },
  'svip-vilenser': { medal: 'right-0', words: 'right-0 text-right', start: { phone: 94.82, desktop: 100 } },
};

type SpendPanelProps = Pick<LoyaltyLookup, 'tier' | 'tiers' | 'totalSpend' | 'next' | 'progress' | 'topTierBenefit'> & {
  locale: Locale;
  dict: {
    loyaltyLookup: Pick<Dictionary['loyaltyLookup'], 'totalSpend' | 'toNext'>;
    /** The tier line, the Account Menu's own ("Bạn đang là …"): drawn on the top tier, and read out on the others. */
    accountMenu: Pick<Dictionary['accountMenu'], 'topTier'>;
    tiers: Dictionary['tiers'];
  };
  className?: string;
};

/**
 * The total spend in the Loyalty Lookup's result (`1007:3362`, phone `1493:66215`): the amount, the four tiers' medals on a track
 * filled to the member's tier plus `progress` of the way to the next, and what is left to reach it. The top tier, which no
 * frame draws, fills the track and says what the holder has. Every value is the read's. For the short form over a tier's
 * medals use the Account Menu's tier card.
 *
 * @summary Total spend on a track of the four member tiers, with what is left to the next one.
 */
export function SpendPanel({ tier, tiers, totalSpend, next, progress = 0, topTierBenefit, locale, dict, className }: SpendPanelProps) {
  const money = (amount: number) => formatPrice(amount, 'VND', locale);
  const tierLine = fill(dict.accountMenu.topTier, { tier: dict.tiers[tier] });
  const reached = tiers.findIndex(({ id }) => id === tier);
  const from = PLACES[tier].start;
  const to = next ? PLACES[next.tier].start : from;
  const filledTo = (width: 'phone' | 'desktop') => `${from[width] + (to[width] - from[width]) * progress}%`;

  return (
    <div data-slot="spend-panel" className={cn('flex min-w-0 flex-col gap-5 rounded-[24px] border border-[#efe3d8] bg-white p-4 shadow-card-2 lg:p-8', className)}>
      <div className="flex flex-col gap-0.5">
        <p className="text-body-12 text-neutral-2 lg:text-body-16">{dict.loyaltyLookup.totalSpend}</p>
        {/* Desktop fills the amount with the frames' `color/ink` #111, which has no token. */}
        <p className="text-title-24 text-neutral-1 lg:text-title-32 lg:text-[#111]">{money(totalSpend)}</p>
      </div>

      {/* The track's text equivalent; on the top tier the message below says the same line. */}
      {next ? <p className="sr-only">{tierLine}</p> : null}
      {/* `-mr-0.5`: the desktop frame's track runs 2px past the panel's other content. */}
      <div
        aria-hidden
        data-slot="spend-track"
        className="@container flex flex-col gap-5 lg:-mr-0.5"
        style={{ '--phone': filledTo('phone'), '--desktop': filledTo('desktop') } as CSSProperties}
      >
        <div className="relative h-5.5">
          <span className="absolute top-1.75 left-0 h-2 w-[94.52%] rounded-full bg-neutral-5 @min-[610px]:w-full" />
          <span data-slot="spend-fill" className="absolute top-1.75 left-0 h-2 w-(--phone) rounded-full bg-primary-4 @min-[610px]:w-(--desktop)" />
          {/* The phone's frame ends the bar with a dot. It is under the medals, so it hides while the holder has just reached one. */}
          <span data-slot="spend-dot" className="absolute top-0.5 left-(--phone) size-4.5 -translate-x-1/2 rounded-full border-3 border-white bg-primary-4 shadow-[0_0_6px_rgb(0_0_0/0.15)] @min-[610px]:hidden" />
          {tiers.map(({ id }) => (
            <span key={id} className={cn('absolute -top-1.25', PLACES[id].medal)}>
              <TierBadge tier={id} label="" className="size-8" />
            </span>
          ))}
        </div>
        <div className="relative h-10 text-body-12 whitespace-nowrap lg:text-body-14">
          {tiers.map(({ id, minSpend }, i) => (
            <p key={id} className={cn('absolute top-0', PLACES[id].words, i <= reached ? 'text-neutral-1' : 'text-neutral-3')}>
              {dict.tiers[id]}
              <br />
              {money(minSpend)}
            </p>
          ))}
        </div>
      </div>

      <div className="flex items-center gap-2.5 rounded-[16px] bg-primary-2 p-3 text-body-14 text-neutral-1 lg:px-4.5 lg:py-3.5 lg:text-body-16">
        <Star04 aria-hidden className="size-6 shrink-0 stroke-[1.5] text-primary-4" />
        {next ? (
          <p className="min-w-0 flex-1">{fill(dict.loyaltyLookup.toNext, { amount: money(next.remaining), tier: dict.tiers[next.tier], benefit: next.benefit[locale] })}</p>
        ) : (
          <div className="min-w-0 flex-1">
            <p>{tierLine}</p>
            <p>{topTierBenefit?.[locale]}</p>
          </div>
        )}
      </div>
    </div>
  );
}
