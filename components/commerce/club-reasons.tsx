import Image from 'next/image';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { PageContainer } from '@/components/layout/page-container';
import points from '@/assets/loyalty/reason-points.svg';
import discount from '@/assets/loyalty/reason-discount.svg';
import birthday from '@/assets/loyalty/reason-birthday.svg';
import lifetime from '@/assets/loyalty/reason-lifetime.svg';

/** The frames' order. The first drawing is smaller than the others and has its own margin in the box. */
const REASONS = [
  { id: 'points', src: points, size: 89.28, className: 'm-[3.125%] w-[93%]' },
  { id: 'discount', src: discount, size: 96, className: 'w-full' },
  { id: 'birthday', src: birthday, size: 96, className: 'w-full' },
  { id: 'lifetime', src: lifetime, size: 96, className: 'w-full' },
] as const;

/**
 * "Tại sao nên tham gia Vivimoon Club?" on the Loyalty Lookup page: four reasons, each a drawing, a name and a line. Four across
 * on desktop (`1007:2998`), two by two on a phone (`1139:11851`). It brings its own band and gutter.
 *
 * @summary The four reasons to join the member club, on a cream band.
 */
export function ClubReasons({ dict }: { dict: Dictionary['loyaltyClub']['reasons'] }) {
  return (
    <section aria-labelledby="club-reasons" className="bg-primary-1 py-8 lg:py-10">
      <PageContainer className="flex flex-col gap-5 py-0 md:py-0 lg:gap-10">
        <h2 id="club-reasons" className="text-center text-title-20 text-neutral-1 lg:text-title-32">{dict.title}</h2>
        <ul className="grid grid-cols-2 gap-x-[11px] gap-y-5 lg:grid-cols-4 lg:gap-6">
          {REASONS.map(({ id, src, size, className }) => (
            <li key={id} className="flex flex-col items-center gap-2 text-center lg:gap-3.5 lg:px-3 lg:py-2">
              <div className="size-16 lg:size-24">
                {/* The phone frame draws the 96px box at 63.36px, in a 64px one. */}
                <div className="size-[63.36px] lg:size-full">
                  <Image src={src} alt="" width={size} height={size} className={className} />
                </div>
              </div>
              {/* `text-wrap`: the frames break lines plainly, where the base style balances headings. */}
              <h3 className="text-wrap text-body-14 text-neutral-1 lg:text-body-18">{dict[id].title}</h3>
              <p className="text-body-12 text-neutral-2 lg:text-body-16">{dict[id].body}</p>
            </li>
          ))}
        </ul>
      </PageContainer>
    </section>
  );
}
