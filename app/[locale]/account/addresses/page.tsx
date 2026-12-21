import { notFound } from 'next/navigation';
import { AccountTitle } from '@/components/layout/account-frame';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { AddressList } from '@/lib/api/schemas/account';
import { AddressesManager } from './addresses-manager';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';

export default async function AddressesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const addresses = await readAccount<AddressList>('/api/account/addresses');
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!addresses) return null;

  return (
    <PageTransition>
      <div className="flex flex-col gap-4 lg:gap-6">
        <AccountTitle>{dict.addresses.title}</AccountTitle>
        <AddressesManager initialAddresses={addresses.addresses} dict={dict.addresses} fullDict={dict} />
      </div>
    </PageTransition>
  );
}
