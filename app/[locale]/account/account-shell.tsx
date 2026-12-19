'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { cn } from '@/lib/utils/cn';
import { ACCOUNT_MENU_ROWS, rowHref } from '@/features/account-menu/rows';
import { useSignOut } from '@/features/account-menu/sign-out';

export type AccountShellDict = Pick<Dictionary['accountMenu'], 'rows' | 'signOut'> & { backToAccount: string; close: string };

/**
 * @summary The frame of every /account page, with the Account Menu's rows as its sidebar; pages get it by living under /account, and the header's menu is `AccountMenu`.
 *
 * Shared frame for every /account page: a sidebar from md up, and on mobile
 * /account itself is the menu while sub-pages show a back link instead. The rows are the
 * Account Menu's one list (spec #343).
 * Which one is on screen is decided by CSS from the pathname, so there is no
 * viewport check in JS. A sub-page plugs in by simply living under /account:
 * the layout wraps it, and the row whose path prefix matches is highlighted.
 */
export function AccountShell({
  locale, name, dict, children,
}: {
  locale: Locale;
  /** The member's name over the rows; absent in the signed-out frame, which shows no account data. */
  name?: string;
  dict: AccountShellDict;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const base = `/${locale}/account`;
  const isHub = pathname === base;
  const signOut = useSignOut(locale, dict.signOut, dict.close);
  // Only a page row is marked as the page shown; "Đổi mật khẩu" shares account info's address.
  const isActive = (row: (typeof ACCOUNT_MENU_ROWS)[number]) =>
    row.group === 'pages' &&
    (pathname.startsWith(rowHref(locale, row.target)) || (isHub && row.id === 'account-info'));
  const rowClass = 'flex w-full items-center gap-3 border-l-2 border-transparent px-3 py-4 text-left text-sm md:py-3';

  return (
    <div className="flex w-full flex-col gap-6 px-4 py-6 md:flex-row md:items-start md:gap-9 md:px-10 md:py-10">
      {!isHub && (
        <Link href={base} className="flex items-center gap-2 text-sm text-muted-foreground md:hidden">
          <ArrowLeft className="size-4" />
          {dict.backToAccount}
        </Link>
      )}
      <aside className={cn('w-full md:block md:w-64 md:shrink-0', !isHub && 'hidden')}>
        {name && <h2 className="text-2xl font-semibold uppercase tracking-tight">{name}</h2>}
        <hr className="my-6 border-border" />
        <nav>
          <ul className="flex flex-col">
            {/* Signed out, the frame has nobody to sign out. */}
            {ACCOUNT_MENU_ROWS.filter((row) => name !== undefined || row.target !== 'sign-out').map((row) => {
              const Icon = row.icon;
              const content = (
                <>
                  <Icon className="size-5" />
                  <span className="flex-1">{dict.rows[row.id]}</span>
                  <ArrowRight className="size-4" />
                </>
              );
              const active = isActive(row);
              return (
                <li key={row.id} className="border-b border-border last:border-b-0 md:border-b-0">
                  {row.target === 'sign-out' ? (
                    <button type="button" onClick={signOut.ask} className={rowClass}>{content}</button>
                  ) : (
                    <Link
                      href={rowHref(locale, row.target)}
                      aria-current={active ? 'page' : undefined}
                      className={cn(rowClass, active && 'md:border-primary md:bg-primary/10 md:text-primary')}
                    >
                      {content}
                    </Link>
                  )}
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>
      {signOut.dialog}
      <div className={cn('min-w-0 flex-1 border border-border p-4 md:p-6', isHub && 'hidden md:block')}>{children}</div>
    </div>
  );
}
