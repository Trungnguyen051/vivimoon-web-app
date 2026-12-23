'use client';

import { useId } from 'react';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import type { LoyaltyMember } from '@/lib/api/schemas/loyalty';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { TierTag } from '@/components/ui/tier';
import { Progress, ProgressIndicator, ProgressTrack } from '@/components/ui/progress';
import { ACCOUNT_MENU_ROWS, rowHref, type AccountMenuRow } from '@/features/account-menu/rows';
import { useSignOut } from '@/features/account-menu/sign-out';
import { useChangePassword } from '@/features/account-menu/change-password';
import type { ChangePasswordDict } from '@/features/account-menu/change-password-dict';
import { useSessionStore } from '@/features/session/session-store';

export type AccountShellDict = Pick<Dictionary['accountMenu'], 'rows' | 'signOut'> & {
  close: string;
  changePassword: ChangePasswordDict;
  tiers: Dictionary['tiers'];
  /** "Chi tiêu thêm {amount} để lên hạng {tier}". */
  toNextTier: string;
  /** The sidebar navigation's accessible name ("Tài khoản của tôi"). */
  navLabel: string;
};

/** How a row looks in each of its three states: the page shown (black), "Đăng xuất" (red), any other. */
const ROW_LOOK = {
  active: { row: 'bg-neutral-1 text-white', box: 'bg-white', icon: 'text-neutral-1' },
  out: { row: 'text-red-2', box: 'bg-red-1', icon: 'text-red-2' },
  idle: { row: 'text-neutral-1', box: 'bg-neutral-6', icon: '' },
};

/**
 * The profile card of the sidebar (`1293:27258`): the member's name, the tier pill, what is left to spend for the next tier and
 * a bar. Every figure is the loyalty read's (ADR-0028): the bar is `member.progress`; with none in the read it is full on the top
 * tier (no `next`, no "chi tiêu thêm") and empty below it.
 */
function ProfileCard({ name, member, locale, dict }: { name: string; member?: LoyaltyMember; locale: Locale; dict: AccountShellDict }) {
  const spendId = useId();
  const percent = member ? (member.progress ?? (member.next ? 0 : 1)) * 100 : 0;
  return (
    <div className="flex flex-col gap-2 rounded-[24px] bg-primary-1 p-6">
      <div className="flex items-center gap-1">
        <span className="min-w-0 truncate text-body-16 text-neutral-1">{name}</span>
        {member ? <TierTag tier={member.tier} className="shrink-0">{dict.tiers[member.tier]}</TierTag> : null}
      </div>
      {member?.next ? (
        <p id={spendId} className="text-body-12 text-neutral-2">
          {fill(dict.toNextTier, { amount: formatPrice(member.next.remaining, 'VND', locale), tier: dict.tiers[member.next.tier] })}
        </p>
      ) : null}
      {member ? (
        <Progress
          value={percent} aria-valuenow={Math.round(percent)}
          {...(member.next ? { 'aria-labelledby': spendId } : { 'aria-label': dict.tiers[member.tier] })}
        >
          <ProgressTrack data-testid="tier-progress" className="overflow-clip rounded-[2px] bg-primary-2">
            <ProgressIndicator className="rounded-[2px] bg-primary-4" />
          </ProgressTrack>
        </Progress>
      ) : null}
    </div>
  );
}

/**
 * @summary The frame of every /account page, with the profile card and the Account Menu's rows as its desktop sidebar; pages get it by living under /account, and the header's menu is `AccountMenu`.
 *
 * Shared frame for every /account page (`1293:27258`): from the desktop breakpoint a 320-wide
 * sidebar, with the profile card over the Account Menu's one list of rows (ADR 0035), the page shown marked;
 * on a phone no sidebar, and each page draws its own title bar (`AccountTitle`). A page plugs in by simply
 * living under /account: the layout wraps it, and the row whose path prefix matches is marked.
 */
export function AccountShell({
  locale, name, member, dict, children,
}: {
  locale: Locale;
  /** The member's name over the rows; absent in the signed-out frame, which shows no account data. */
  name?: string;
  /** The loyalty read's member part; absent when there is none to show (signed out). */
  member?: LoyaltyMember;
  dict: AccountShellDict;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  // A saved name shows at once: the session store's user, which account info replaces on save, over the server's read.
  const sessionName = useSessionStore((s) => s.user?.name);
  const signOut = useSignOut(locale, dict.signOut, dict.close);
  const changePassword = useChangePassword(locale, dict.changePassword, dict.close);
  const onAction = { 'change-password': changePassword.open, 'sign-out': signOut.ask };
  // Only a page row is marked as the page shown; the actions open pop-ups.
  const isActive = (row: AccountMenuRow) => row.group === 'pages' && pathname.startsWith(rowHref(locale, row.target));
  const rows = (group: AccountMenuRow['group']) =>
    // Signed out, the frame has nobody to sign out or to change a password for.
    ACCOUNT_MENU_ROWS.filter((row) => row.group === group && (name !== undefined || row.group === 'pages'));

  function rowList(group: AccountMenuRow['group']) {
    return rows(group).map((row) => {
      const Icon = row.icon;
      const out = row.id === 'sign-out';
      const active = isActive(row);
      const look = out ? ROW_LOOK.out : active ? ROW_LOOK.active : ROW_LOOK.idle;
      const content = (
        <>
          <span className={cn('flex size-10 shrink-0 items-center justify-center rounded-[12px]', look.box)}>
            <Icon className={cn('size-5', look.icon)} />
          </span>
          <span className="flex-1 text-body-16">{dict.rows[row.id]}</span>
          {group === 'pages' ? <ChevronRight className="size-5 text-neutral-3" /> : null}
        </>
      );
      const rowClass = cn('flex w-full items-center gap-3 rounded-[16px] p-2 text-left', look.row);
      return (
        <li key={row.id}>
          {row.group === 'actions' ? (
            <button type="button" onClick={onAction[row.id]} className={rowClass}>{content}</button>
          ) : (
            <Link href={rowHref(locale, row.target)} aria-current={active ? 'page' : undefined} className={rowClass}>
              {content}
            </Link>
          )}
        </li>
      );
    });
  }

  return (
    <div className="flex w-full flex-col p-4 lg:flex-row lg:items-start lg:gap-10 lg:p-10">
      <aside className="hidden w-80 shrink-0 flex-col gap-4 lg:flex">
        {name !== undefined && <ProfileCard name={sessionName ?? name} member={member} locale={locale} dict={dict} />}
        <nav aria-label={dict.navLabel} className="flex flex-col gap-1 rounded-[24px] border border-neutral-5 bg-white p-2">
          <ul className="flex flex-col gap-1">{rowList('pages')}</ul>
          <hr className="border-neutral-5" />
          <ul className="flex flex-col gap-1">{rowList('actions')}</ul>
        </nav>
      </aside>
      {changePassword.dialog}
      {signOut.dialog}
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
