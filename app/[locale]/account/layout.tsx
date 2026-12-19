import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { User } from '@/lib/api/schemas/auth';
import { AccountShell } from './account-shell';
import { AccountSignIn } from './account-sign-in';
import { readAccount } from './read-account';

export default async function AccountLayout({
  children, params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale: raw } = await params;
  if (!isLocale(raw)) notFound();
  const locale: Locale = raw;
  const dict = getDictionary(locale);
  const user = await readAccount<User>('/api/account');

  return (
    <AccountShell
      locale={locale}
      name={user?.name}
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, backToAccount: dict.account.backToAccount, close: dict.common.close }}
    >
      {/* Signed out: the empty frame, with the pop-up over it (spec #343). */}
      {user ? children : <AccountSignIn locale={locale} />}
    </AccountShell>
  );
}
