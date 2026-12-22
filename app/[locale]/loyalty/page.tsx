import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { PageTransition } from '@/components/layout/page-transition';
import { LoyaltyView } from './loyalty-view';

type Props = { params: Promise<{ locale: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return { title: getDictionary(locale).loyaltyLookup.title };
}

export default async function LoyaltyPage({ params }: Props) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const { loyaltyLookup, auth, tiers, common, checkout } = getDictionary(locale);
  return (
    <PageTransition>
      {/* The frames draw the footer straight under the content, without the shell's gap. */}
      <div data-footer-flush className="flex w-full flex-col">
        <LoyaltyView
          locale={locale}
          dict={{ loyaltyLookup, auth, tiers, close: common.close, invalidPhone: checkout.errors.invalidPhone }}
        />
      </div>
    </PageTransition>
  );
}
