import { notFound } from 'next/navigation';
import { AccountTitle } from '@/components/layout/account-frame';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { User } from '@/lib/api/schemas/auth';
import { AccountInfo } from '../account-info';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);

  const user = await readAccount<User>('/api/account');
  // Signed out, nothing: the layout shows the empty frame with the pop-up (spec #343).
  if (!user) return null;

  return (
    <PageTransition>
      <div className="flex w-full flex-col gap-4 lg:gap-6">
        <AccountTitle>{dict.account.accountInfo}</AccountTitle>
        <AccountInfo user={user} locale={locale} dict={dict.account} genders={dict.auth.completeProfile.genders} signOutDict={dict.accountMenu.signOut} closeLabel={dict.common.close} />
      </div>
    </PageTransition>
  );
}
