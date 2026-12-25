import { notFound } from 'next/navigation';
import { Arrive } from '@/components/layout/arrive';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import type { AddressList } from '@/lib/api/schemas/account';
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

  const list = await readAccount<AddressList>('/api/account/addresses');
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!list) return <SessionEnded />;

  return (
    <PageTransition>
      <PageTop once />
      <Arrive />
      <AddressesView list={list} dict={getDictionary(locale)} />
    </PageTransition>
  );
}
