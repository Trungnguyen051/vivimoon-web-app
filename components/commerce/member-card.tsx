import Image from 'next/image';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { LoyaltyLookup, Tier } from '@/lib/api/schemas/loyalty';
import { TierBadge } from '@/components/ui/tier';
import { cn } from '@/lib/utils/cn';
import cardCrown from '@/assets/tier/card-crown.svg';
import { formatMonth } from '@/lib/utils/format';

/**
 * Only the Vip Vilenser card is drawn. The other three take the colours of their own tier tag (`components/ui/tier.tsx`):
 * a designer gap (spec #466). `from` and `to` are the ends of the same slanted gradient.
 */
const looks: Record<Tier, { from: string; to: string; text: string; value: string }> = {
  thuong: { from: '#f0f0f0', to: '#bdbdbd', text: 'text-neutral-1', value: 'text-neutral-2' },
  vilenser: { from: '#fffefc', to: 'var(--color-primary-2)', text: 'text-neutral-1', value: 'text-primary-5' },
  'vip-vilenser': { from: '#f5e8d2', to: '#c4b08e', text: 'text-neutral-1', value: 'text-[#49342b]' },
  'svip-vilenser': { from: '#987f55', to: 'var(--color-primary-5)', text: 'text-primary-2', value: 'text-primary-2' },
};

/**
 * A member's card in the Loyalty Lookup's result (`1007:3321`, phone `1493:66192`): the tier's medal and name, then the
 * holder's name, phone and month of joining. A field the API left out is hidden. For the tier alone use `TierTag` or `TierBadge`.
 *
 * @summary Gradient card with a tier's medal and its holder's name, phone and member-since month.
 */
export function MemberCard({ tier, tierName, name, phone, memberSince, dict, className }: {
  /** The tier's name in the dictionary. */
  tierName: string;
  dict: Dictionary['loyaltyLookup']['card'];
  className?: string;
} & Pick<LoyaltyLookup, 'tier' | 'name' | 'phone' | 'memberSince'>) {
  const look = looks[tier];
  const label = 'text-body-12 lg:text-body-14';
  // The desktop frame writes the values in Be Vietnam Pro SemiBold; the phone's keep the body font.
  const value = cn('text-body-16 break-words lg:font-(family-name:--font-be-vietnam-pro) lg:leading-5 lg:font-semibold lg:tracking-[0.04em]', look.value);
  const field = 'flex min-w-0 flex-col gap-0.5';

  return (
    <div
      data-slot="member-card"
      style={{ backgroundImage: `linear-gradient(161.77deg, ${look.from} 8.3333%, ${look.to} 94.645%)` }}
      className={cn('relative flex flex-col justify-between gap-10 overflow-clip rounded-[28px] p-4 lg:min-h-75 lg:p-8', look.text, className)}
    >
      <Image
        src={cardCrown}
        alt=""
        width={191.559}
        height={134.04}
        className="pointer-events-none absolute top-[-1.43px] right-[-2.65px] h-auto w-[122.93px] max-w-none lg:top-[-12.49px] lg:right-[-37.95px] lg:w-[191.56px]"
      />
      <div className="relative flex items-center gap-3">
        <TierBadge tier={tier} label="" className="size-10 shrink-0 lg:size-16" />
        <p className="text-title-24 lg:text-title-32">{tierName}</p>
      </div>
      <dl className="relative grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-6">
        {name ? (
          <div className={field}>
            <dt className={label}>{dict.name}</dt>
            <dd className={value}>{name}</dd>
          </div>
        ) : null}
        <div className={cn(field, 'col-start-2 text-right')}>
          <dt className={label}>{dict.phone}</dt>
          <dd className={value}>{phone}</dd>
        </div>
        {memberSince ? (
          <div className={cn(field, 'col-start-1')}>
            <dt className={label}>{dict.memberSince}</dt>
            <dd className={value}>{formatMonth(memberSince)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}
