import { notFound, redirect } from 'next/navigation';
import { isLocale, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fetchViaSelf } from '@/lib/api/server-fetch';
import type { ApiResult } from '@/lib/api/client';
import type { User } from '@/lib/api/schemas/auth';
import { AccountShell } from './account-shell';

/** Same-origin round-trip for mutable state, as in profile/page.tsx (ADR-0002). */
async function fetchData<T>(path: string, locale: string): Promise<T> {
  const result = (await (await fetchViaSelf(path)).json()) as ApiResult<T>;
  if (!result.ok) redirect(`/${locale}/sign-in?next=${encodeURIComponent(`/${locale}/account`)}`);
  return result.data;
}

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
  const user = await fetchData<User>('/api/account', locale);

  return (
    <AccountShell
      locale={locale}
      name={user.name}
      dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, backToAccount: dict.account.backToAccount, close: dict.common.close }}
    >
      {children}
    </AccountShell>
  );
}
