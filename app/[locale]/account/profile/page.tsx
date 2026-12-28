import { notFound } from 'next/navigation';
import { isLocale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import type { User } from '@/lib/api/schemas/auth';
import { firstParam } from '@/lib/utils/search-params';
import { EDIT_BIRTHDAY } from '@/features/account-menu/rows';
import { AccountInfo } from '../account-info';
import { Arrive } from '@/components/layout/arrive';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';
import { readAccount } from '../read-account';
import { SessionEnded } from '../session-ended';
import { fixedPageMetadata } from '@/lib/seo/page-metadata';

export const generateMetadata = fixedPageMetadata({ path: '/account/profile', listed: false, title: (dict) => dict.account.title });

export default async function AccountPage({ params, searchParams }: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dict = getDictionary(locale);
  // `?edit=birthday` (the Account Menu's "Thêm ngay") opens the form on the birthday; any other value is ignored.
  const edit = firstParam((await searchParams).edit) === EDIT_BIRTHDAY ? EDIT_BIRTHDAY : undefined;

  const user = await readAccount<User>('/api/account');
  // Signed out: the account layout shows the empty frame with the pop-up (spec #343).
  if (!user) return <SessionEnded />;

  return (
    <PageTransition>
      <PageTop once />
      <Arrive />
      {/* Keyed by the target, so "Thêm ngay" pressed on this page opens the form and does not wait for a remount; and by the member, so that
          another one who signs in over the page does not find, or save, the last one's details. The same member keeps what they typed. */}
      <AccountInfo key={`${user.id} ${edit ?? 'view'}`} user={user} dict={dict.account} genders={dict.auth.completeProfile.genders} edit={edit} />
    </PageTransition>
  );
}
