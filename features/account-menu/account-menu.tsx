'use client';
import { Fragment, useEffect, useState, type CSSProperties } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ChevronRight, Gift01, XClose } from '@untitledui/icons';
import { Sheet, SheetClose, SheetContent, SheetTitle } from '@/components/ui/sheet';
import { Button, buttonVariants } from '@/components/ui/button';
import { TierBadge, type Tier } from '@/components/ui/tier';
import { apiRequest } from '@/lib/api/client';
import type { Wallet } from '@/lib/api/schemas/cart';
import type { LoyaltyMember } from '@/lib/api/schemas/loyalty';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPrice } from '@/lib/utils/format';
import { cn } from '@/lib/utils/cn';
import { LG_UP } from '@/lib/utils/breakpoints';
import { useSessionStore } from '@/features/session/session-store';
import { ACCOUNT_MENU_ROWS, birthdayHref, rowHref, type AccountMenuRow } from './rows';
import { readLoyaltyAndAnnounce } from '@/features/loyalty/read-loyalty';
import { useSignOut } from './sign-out';
import { useChangePassword } from './change-password';
import { changePasswordDict } from './change-password-dict';

/** What the menu's two reads gave: the member's tier part and the wallet's size, or a failure of either. */
type AccountMenuReads = { member: LoyaltyMember; vouchers: number } | 'loading' | 'failed';

type PanelProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** The account's full name, for the greeting. */
  name: string;
  /** Whether the account has a birthday on file; without one the birthday banner shows. */
  hasBirthday: boolean;
  reads: AccountMenuReads;
  /** Reads again after a failure. */
  onRetry: () => void;
  locale: Locale;
  dict: Dictionary;
};

/**
 * @summary The Account Menu as its frames draw it, fed its data as props; in the app use `AccountMenu`, which the header already opens.
 *
 * The kit's Sheet from the right (spec #343): 440px wide and full height on desktop, the mobile
 * frame's panel (32px of page left showing) on mobile. Closes by X or the backdrop, and by Esc on
 * desktop only; no swipe. Greeting, tier card, birthday banner, then the one list of rows.
 */
export function AccountMenuPanel({ open, onOpenChange, name, hasBirthday, reads, onRetry, locale, dict }: PanelProps) {
  const t = dict.accountMenu;
  const close = () => onOpenChange(false);
  // Outside the account a link read ahead draws the account's layout, whose loyalty read spends the tier-up notice before anybody
  // sees it. Inside, that layout stands already, and the outline comes at once.
  const isInAccount = usePathname().startsWith(`/${locale}/account/`);
  const prefetch = isInAccount ? undefined : false;
  const signOut = useSignOut(locale, t.signOut, dict.common.close);
  // Handing over to the sign-in pop-up closes the menu too, so two modal layers never hold focus at once.
  const changePassword = useChangePassword(locale, changePasswordDict(dict), dict.common.close, close);
  const onAction = { 'change-password': changePassword.open, 'sign-out': signOut.ask };

  return (
    <Sheet
      open={open}
      onOpenChange={(next, { reason }) => {
        // Spec #343: mobile closes by X or the backdrop only; the width is checked at the moment of the key.
        if (!next && reason === 'escape-key' && !window.matchMedia(LG_UP).matches) return;
        onOpenChange(next);
      }}
    >
      <SheetContent
        side="right"
        showCloseButton={false}
        className="gap-5 overflow-y-auto px-4 pt-5 pb-8 shadow-[-8px_0_12px_rgb(0_0_0/0.12)] data-[side=right]:w-[calc(100%-2rem)] data-[side=right]:sm:max-w-none lg:gap-6 lg:p-8 lg:data-[side=right]:w-[440px]"
      >
        <div className="flex items-start gap-3">
          <SheetTitle className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-body-14 text-neutral-2 lg:text-body-16">{t.greeting}</span>{' '}
            <span className="text-title-20 text-neutral-1 lg:text-title-24">{name}</span>
          </SheetTitle>
          <SheetClose className="flex size-10 shrink-0 items-center justify-center rounded-full bg-neutral-1 text-white outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <XClose className="size-5" />
            <span className="sr-only">{dict.common.close}</span>
          </SheetClose>
        </div>

        {reads === 'loading' ? (
          <div aria-busy className="h-28 shrink-0 rounded-2xl bg-neutral-6 lg:h-34 lg:rounded-3xl" />
        ) : reads === 'failed' ? (
          // In place of the tier card; the rows below still work (CODING_STANDARDS: a visible failure state).
          <div role="alert" className="flex flex-col items-start gap-3 rounded-2xl bg-neutral-6 p-3 lg:rounded-3xl lg:p-6">
            <p className="text-body-14 text-neutral-2 lg:text-body-16">{t.failed}</p>
            <Button variant="outline" tone="black" size="sm" onClick={onRetry}>{t.retry}</Button>
          </div>
        ) : (
          <TierCard member={reads.member} locale={locale} dict={dict} onNavigate={close} />
        )}

        {hasBirthday ? null : (
          <section className="flex shrink-0 flex-col items-start gap-4 rounded-2xl bg-primary-4 p-3 text-white lg:rounded-3xl lg:p-6">
            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2">
                <span className="flex size-8 items-center justify-center rounded-full bg-primary-3 lg:size-10">
                  <Gift01 className="size-5 lg:size-6" />
                </span>
                <h3 className="text-title-20 lg:text-title-24">{t.birthdayTitle}</h3>
              </div>
              <p className="text-body-12 lg:text-body-14">{t.birthdayBody}</p>
            </div>
            <Link href={birthdayHref(locale)} prefetch={prefetch} onClick={close} className={buttonVariants({ variant: 'outline', tone: 'white' })}>
              {t.addBirthday}
            </Link>
          </section>
        )}

        <hr className="border-neutral-5" />
        {rowList(ACCOUNT_MENU_ROWS.filter((r) => r.group === 'pages'))}
        <hr className="border-neutral-5" />
        {rowList(ACCOUNT_MENU_ROWS.filter((r) => r.group === 'actions'))}
        {/* Inside the menu, so they are the menu's nested pop-ups: the menu stays open behind them (frame 1357:27663) and Esc closes only the pop-up. */}
        {changePassword.dialog}
        {signOut.dialog}
      </SheetContent>
    </Sheet>
  );

  function rowList(rows: AccountMenuRow[]) {
    return (
      <ul className="flex flex-col gap-1">
        {rows.map((row) => {
          const Icon = row.icon;
          const out = row.id === 'sign-out';
          const body = (
            <>
              <span className={cn('flex size-8 shrink-0 items-center justify-center rounded-xl lg:size-10', out ? 'bg-red-1' : 'bg-neutral-6')}>
                <Icon className={cn('size-5', out && 'text-red-2')} />
              </span>
              <span className={cn('flex flex-1 items-center gap-2 text-body-14 lg:text-body-16', out ? 'text-red-2' : 'text-neutral-1')}>
                {t.rows[row.id]}
                {row.id === 'vouchers' && typeof reads === 'object' && reads.vouchers > 0 ? (
                  // The space keeps the count a word of its own in the row's name ("Ví Voucher 1").
                  <>{' '}<span className="flex size-7 items-center justify-center rounded-full bg-red-2 text-body-14 text-white">{reads.vouchers}</span></>
                ) : null}
              </span>
              {row.group === 'pages' ? <ChevronRight className="size-5 text-neutral-3" /> : null}
            </>
          );
          // The frames draw "Đổi mật khẩu" with 8px all round, its icon 4px left of the other rows'.
          const rowClass = cn('flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left', row.id === 'change-password' && 'px-2');
          return (
            <li key={row.id}>
              {row.group === 'actions' ? (
                <button type="button" onClick={onAction[row.id]} className={rowClass}>{body}</button>
              ) : (
                <Link href={rowHref(locale, row.target)} prefetch={prefetch} onClick={close} className={rowClass}>{body}</Link>
              )}
            </li>
          );
        })}
      </ul>
    );
  }
}

/**
 * Where the mobile frames (`1424:100218`, `1424:100758`) put each tier's medal and dot, in px of
 * the 287px track: unevenly, and the last dot sits at the track's end, not over its medal. Desktop
 * spaces both evenly, each dot over its medal. Keyed by tier, so a new tier does not compile without its place.
 */
const MOBILE_TRACK = {
  width: 287,
  end: 250.22,
  medals: { thuong: 0, vilenser: 80, 'vip-vilenser': 160, 'svip-vilenser': 259 },
  dots: { thuong: 8, vilenser: 88.55, 'vip-vilenser': 166.67, 'svip-vilenser': 242.68 },
} satisfies { width: number; end: number; medals: Record<Tier, number>; dots: Record<Tier, number> };

/** A track element's left or width: `--mobile` the mobile frame's px as a share of the track, `--desktop` the desktop length. */
const trackOffset = (mobile: number, desktop: string) =>
  ({ '--mobile': `${(mobile / MOBILE_TRACK.width) * 100}%`, '--desktop': `calc(${desktop})` }) as CSSProperties;

/**
 * The tier card: the next tier and what it still takes, or on the top tier that tier and its
 * benefit line, over the four medals as a track. Every value is the loyalty read's (ADR-0028).
 * The whole card opens the Loyalty Lookup.
 */
function TierCard({ member, locale, dict, onNavigate }: { member: LoyaltyMember; locale: Locale; dict: Dictionary; onNavigate: () => void }) {
  const t = dict.accountMenu;
  const reached = member.tiers.indexOf(member.tier);
  const steps = member.tiers.length - 1;
  return (
    <Link
      href={`/${locale}/loyalty`}
      onClick={onNavigate}
      className={cn('flex shrink-0 flex-col gap-4 rounded-2xl p-3 lg:rounded-3xl lg:p-6', reached === 0 ? 'bg-neutral-6' : 'bg-primary-1')}
    >
      <span className="flex items-center gap-1">
        {member.next ? (
          <span className="flex-1 text-body-14 text-neutral-2 lg:text-body-16">
            {fill(t.toNextTier, { amount: formatPrice(member.next.remaining, 'VND', locale), tier: dict.tiers[member.next.tier] })}
          </span>
        ) : (
          <span className="flex-1 text-body-14 text-primary-5 lg:text-body-18">{fill(t.topTier, { tier: dict.tiers[member.tier] })}</span>
        )}
        <ChevronRight className="size-6 text-neutral-1" />
      </span>
      {member.next ? null : <span className="text-body-14 text-neutral-2 lg:text-body-16">{member.topTierBenefit}</span>}
      <span className="relative block h-12">
        <span className="absolute top-1 left-3.5 h-1 w-(--mobile) rounded-xs bg-neutral-4 lg:w-(--desktop)" style={trackOffset(MOBILE_TRACK.end - 14, '100% - 28px')} />
        {/* Filled up to the member's own dot, the whole track on the top tier; the backend gives no spend, so nothing between dots. */}
        <span
          className="absolute top-1 left-3.5 h-1 w-(--mobile) rounded-xs bg-primary-4 lg:w-(--desktop)"
          style={trackOffset((reached === steps ? MOBILE_TRACK.end : MOBILE_TRACK.dots[member.tier] + 6) - 14, `(100% - 28px) * ${reached / steps}`)}
        />
        {member.tiers.map((tier, i) => (
          <Fragment key={tier}>
            <span
              className={cn('absolute top-0 left-(--mobile) size-3 rounded-full lg:left-(--desktop)', i <= reached ? 'bg-primary-4' : 'bg-neutral-4')}
              style={trackOffset(MOBILE_TRACK.dots[tier], `(100% - 28px) * ${i / steps} + 8px`)}
            />
            {/* The member's own medal is the tier badge; the others only mark the track. */}
            <span className="absolute top-5 left-(--mobile) lg:left-(--desktop)" style={trackOffset(MOBILE_TRACK.medals[tier], `(100% - 28px) * ${i / steps}`)}>
              <TierBadge tier={tier} label={i === reached ? dict.tiers[tier] : ''} className="size-7" />
            </span>
          </Fragment>
        ))}
      </span>
    </Link>
  );
}

/**
 * @summary The Account Menu for the signed-in shopper, opened by the header's account icon; to show its drawn states with data, use `AccountMenuPanel`.
 *
 * Reads the loyalty member part and the voucher wallet each time it opens; the name and the
 * birthday come from the session.
 */
export function AccountMenu({ open, onOpenChange, locale, dict }: Pick<PanelProps, 'open' | 'onOpenChange' | 'locale' | 'dict'>) {
  const user = useSessionStore((s) => s.user);
  const [reads, setReads] = useState<AccountMenuReads>('loading');
  const [attempt, setAttempt] = useState(0);
  // Each opening starts from the placeholder, never the last opening's answers or failure.
  const [wasOpen, setWasOpen] = useState(open);
  if (open !== wasOpen) {
    setWasOpen(open);
    if (open) setReads('loading');
  }

  useEffect(() => {
    if (!open) return;
    let live = true;
    Promise.all([readLoyaltyAndAnnounce(dict), apiRequest<Wallet>('/api/vouchers')]).then(([loyalty, vouchers]) => {
      if (live) setReads(loyalty.ok && vouchers.ok ? { member: loyalty.data.member, vouchers: vouchers.data.counts.available } : 'failed');
    });
    return () => {
      live = false;
    };
  }, [open, attempt, dict]);

  if (!user) return null;
  return (
    <AccountMenuPanel
      open={open}
      onOpenChange={onOpenChange}
      name={user.name}
      hasBirthday={Boolean(user.dob)}
      reads={reads}
      onRetry={() => {
        setReads('loading');
        setAttempt((n) => n + 1);
      }}
      locale={locale}
      dict={dict}
    />
  );
}
