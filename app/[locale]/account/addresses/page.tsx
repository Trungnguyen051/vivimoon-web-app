import { notFound } from 'next/navigation';
import { Arrive } from '@/components/layout/arrive';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import type { AddressList } from '@/lib/api/schemas/account';
import type { User } from '@/lib/api/schemas/auth';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { readAccount } from '../read-account';
import { SessionEnded } from '../session-ended';
import { AddressesView } from './addresses-view';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/account/addresses', listed: false, title: (dict) => dict.addresses.title });

export default async function AddressesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  // The account is the read the layout makes: React asks once for both.
  const [list, user] = await Promise.all([readAccount<AddressList>('/api/account/addresses'), readAccount<User>('/api/account')]);
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!list || !user) return <SessionEnded />;

  return (
    <PageTransition>
      <PageTop once />
      <Arrive />
      {/* Keyed by the member: another one who signs in over the page starts afresh, the same one keeps what they typed. */}
      <AddressesView key={user.id} memberId={user.id} list={list} dict={getDictionary(locale)} />
    </PageTransition>
  );
}
