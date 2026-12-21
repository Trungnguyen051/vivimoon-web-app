import { notFound } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { User } from '@/lib/api/schemas/auth';
import type { LoyaltyBalance } from '@/lib/api/schemas/loyalty';
import { AnnounceTierUp } from '@/features/loyalty/read-loyalty';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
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
  // The profile card's tier part is the loyalty read the Account Menu reads; both answer `null` with no session. A failed loyalty
  // read only leaves the tier figures out of the card: it is decoration, and must not take every account page down with it.
  const [user, loyalty] = await Promise.all([
    readAccount<User>('/api/account'),
    readAccount<LoyaltyBalance>('/api/loyalty').catch(() => null),
  ]);

  return (
    <AccountShell
      locale={locale}
      name={user?.name}
      member={loyalty?.member}
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
    >
      {/* This read spent any pending tier-up notice, so the frame announces it, as every loyalty read does (#350). */}
      <AnnounceTierUp dict={{ accountMenu: { tierUp: dict.accountMenu.tierUp }, tiers: dict.tiers }} tier={loyalty?.member.tierUp} />
      {/* Signed out: the empty frame, with the pop-up over it (spec #343). */}
      {user ? children : <AccountSignIn locale={locale} />}
    </AccountShell>
  );
}
