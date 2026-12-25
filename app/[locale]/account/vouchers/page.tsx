import { notFound } from 'next/navigation';
import { Arrive } from '@/components/layout/arrive';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import type { Wallet } from '@/lib/api/schemas/cart';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { parseWalletTab } from '@/lib/vouchers/wallet';
import { firstParam } from '@/lib/utils/search-params';
import { readAccount } from '../read-account';
import { SessionEnded } from '../session-ended';
import { VouchersView } from './vouchers-view';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/account/vouchers', listed: false, title: (dict) => dict.vouchers.title });

/** `/account/vouchers?tab=`: the tab is the address, so Back returns to it; a malformed one reads as "Có thể dùng" (ADR 0039). */
export default async function VoucherWalletPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const [{ locale: raw }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const tab = parseWalletTab(firstParam(query.tab));

  const wallet = await readAccount<Wallet>(`/api/vouchers?tab=${tab}`);
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!wallet) return <SessionEnded />;

  return (
    <PageTransition>
      <PageTop once />
      <Arrive list={tab} />
      <VouchersView wallet={wallet} tab={tab} locale={locale} dict={getDictionary(locale)} />
    </PageTransition>
  );
}
