import type { Metadata } from 'next';
import { notFound, unstable_rethrow } from 'next/navigation';
import { loyalty } from '@/lib/api/resources/loyalty';
import type { LoyaltyLookup } from '@/lib/api/schemas/loyalty';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../account/read-account';
import { LoyaltyView } from './loyalty-view';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: getDictionary(locale).loyaltyLookup.title };
}

/** The signed-in member's own result, `null` for a visitor. A failure leaves the form, which can still ask, with a line that says so. */
async function readOwn(): Promise<LoyaltyLookup | null | 'failed'> {
  try {
    return await readAccount<LoyaltyLookup>('/api/loyalty/lookup');
  } catch (error) {
    unstable_rethrow(error);
    return 'failed';
  }
}

export default async function LoyaltyPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { loyaltyLookup, loyaltyClub, auth, tiers, accountMenu, common, checkout } = getDictionary(locale);
  const carousel = { previous: common.previousSlide, next: common.nextSlide, goToSlide: common.goToSlide, carousel: common.carousel, slide: common.slide };
  const [own, club] = await Promise.all([readOwn(), loyalty.club()]);
  return (
    <PageTransition>
      {/* The frames draw the footer straight under the content, without the shell's gap. */}
      <div data-footer-flush className="flex w-full flex-col">
        <LoyaltyView
          // A new server read starts the view again: signing in or out, or the Account Menu's tier card, wins over a phone looked up before.
          key={own === 'failed' ? 'failed' : own ? `${own.phone} ${own.updatedAt}` : 'signed-out'}
          own={own}
          locale={locale}
          club={club}
          dict={{ loyaltyLookup, loyaltyClub, auth, tiers, accountMenu: { topTier: accountMenu.topTier }, close: common.close, invalidPhone: checkout.errors.invalidPhone, carousel }}
        />
      </div>
    </PageTransition>
  );
}
