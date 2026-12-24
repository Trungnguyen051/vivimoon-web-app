import { notFound, unstable_rethrow } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { User } from '@/lib/api/schemas/auth';
import type { LoyaltyRead } from '@/lib/api/schemas/loyalty';
import { AnnounceTierUp } from '@/features/loyalty/read-loyalty';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { AddressesOutline, FavoritesOutline, OrdersOutline, ProfileOutline, VouchersOutline } from '@/components/commerce/account-outlines';
import { AccountOutlines } from './account-loading';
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
  // read only leaves the tier figures out of the card: it is decoration, and must not take every account page down with it. The log says it.
  const [user, loyalty] = await Promise.all([
    readAccount<User>('/api/account'),
    readAccount<LoyaltyRead>('/api/loyalty').catch((error) => {
      // Next's own signals are no failed read (a build stops the page here, at its cookies). `/api/loyalty` never answers
      // `not_found`, so no 404 leaves here.
      unstable_rethrow(error);
      console.error('Account loyalty read failed', error);
      return null;
    }),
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
      {user ? (
        <AccountOutlines
          value={{
            profile: <ProfileOutline title={dict.account.accountInfo} />,
            addresses: <AddressesOutline title={dict.addresses.title} />,
            favorites: <FavoritesOutline title={dict.favorites.title} />,
            vouchers: <VouchersOutline title={dict.vouchers.title} />,
            orders: <OrdersOutline title={dict.orders.title} />,
          }}
        >
          {children}
        </AccountOutlines>
      ) : <AccountSignIn locale={locale} />}
    </AccountShell>
  );
}
