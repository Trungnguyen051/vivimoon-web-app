import Link from 'next/link';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';
import { FadeImage } from '@/components/layout/fade-image';
import { Button, buttonVariants } from '@/components/ui/button';
import joinBanner from '@/assets/loyalty/join-banner.png';

/**
 * "Trở thành hội viên Vivimoon" on the Loyalty Lookup page: a picture behind the words and two buttons, right on desktop
 * (`1007:3143`), at the foot on a phone (`1139:12028`). For signing in use `SignInBanner`: joining the club needs no account.
 *
 * @summary Full-width picture banner that invites a shopper into the member club.
 */
export function JoinBanner({ dict, shopHref, onLookUp }: {
  dict: Dictionary['loyaltyClub']['banner'];
  /** Where "Mua đơn đầu tiên" goes: Products Home. */
  shopHref: string;
  /** "Tra cứu hạng": back to the page's phone field. */
  onLookUp: () => void;
}) {
  const button = 'w-full lg:w-auto lg:flex-1';
  return (
    <section aria-labelledby="club-join" className="relative flex min-h-110 flex-col justify-end overflow-hidden px-4 py-8 md:px-10 lg:min-h-115 lg:flex-row lg:items-center lg:pr-30">
      {/* The phone frame's crop of the same picture. */}
      <div className="absolute top-[-6.37%] left-[-21.41%] h-full w-[208.59%] bg-neutral-5 lg:inset-0 lg:w-full">
        <FadeImage src={joinBanner} alt="" fill sizes="(min-width: 1024px) 100vw, 209vw" className="object-cover" />
      </div>
      <div className="absolute inset-0 bg-[linear-gradient(to_bottom,#fbf3ec00_12.331%,#fbf3eceb_59.168%,#f6e3e1_100.65%)] lg:bg-[linear-gradient(to_right,#fbf3ec00_30%,#fbf3eceb_62%,#f6e3e1_100%)]" />
      <div className="relative flex flex-col gap-4 lg:w-120 lg:gap-4.5">
        <div className="flex flex-col gap-2 lg:gap-4.5">
          {/* `text-wrap`: "Vivimoon" stands alone on the second line, as drawn; the base style balances headings. */}
          <h2 id="club-join" className="text-wrap text-title-24 text-neutral-1 lg:text-title-48">{dict.title}</h2>
          <p className="text-body-14 text-neutral-2 lg:text-body-16 lg:text-neutral-1">{dict.body}</p>
        </div>
        <div className="flex flex-col gap-2 lg:flex-row">
          <Link href={shopHref} className={cn(buttonVariants({ tone: 'black', size: 'lg' }), button)}>{dict.shop}</Link>
          <Button type="button" variant="outline" tone="black" size="lg" className={button} onClick={onLookUp}>{dict.lookUp}</Button>
        </div>
      </div>
    </section>
  );
}
