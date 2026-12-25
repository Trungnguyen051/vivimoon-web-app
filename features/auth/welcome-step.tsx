'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { apiRequest } from '@/lib/api/client';
import type { Voucher, Wallet } from '@/lib/api/schemas/cart';
import type { Tier } from '@/components/ui/tier';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { Button, buttonVariants } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';
import { DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { FieldError } from '@/components/ui/field';
import { TierTag } from '@/components/ui/tier';
import { VoucherTicket } from '@/components/commerce/voucher-ticket';
import { readLoyaltyAndAnnounce } from '@/features/loyalty/read-loyalty';
import { useSessionStore } from '@/features/session/session-store';
import { useAuthStore } from './auth-store';
import { greetingName } from './step-parts';
import { useLeave } from './use-signed-in';

/** The words the welcome step borrows from outside the pop-up: tier names, the loyalty read's toast, the ticket. */
export type WelcomeDict = Pick<Dictionary, 'accountMenu' | 'tiers' | 'voucherTicket'>;

/** What the welcome step shows from the two reads; a read that has not answered leaves its part out, and a failed one sets `failed`. */
export type WelcomeReads = { vouchers?: Voucher[]; tier?: Tier; failed?: boolean };

/**
 * @summary The pop-up's last sign-up step, greeting the new member with their wallet and tier; nothing outside the pop-up opens it.
 *
 * Welcome (frames 1196:24876 desktop, 1430:29436 mobile): the vouchers the wallet returns, each a
 * `VoucherTicket` (with its "Điều kiện"), and the tier tag.
 * "Mua sắm ngay" and X close and stay (or go to `next`); "Xem quyền lợi" goes to `/loyalty`.
 * A failed read says so, with a link to the voucher wallet, where the gifts are.
 */
export function WelcomeStep({ locale, dict, shared, reads: given }: {
  locale: Locale;
  dict: Dictionary['auth'];
  /** The words the welcome step borrows from outside `auth`: tier names, the tier-up toast, the voucher ticket. */
  shared: WelcomeDict;
  /** The reads' answers, instead of making them. The stories feed mock data here: the project has no network mock. */
  reads?: WelcomeReads;
}) {
  const t = dict.welcome;
  const user = useSessionStore((s) => s.user);
  const close = useAuthStore((s) => s.close);
  const leave = useLeave();
  const [reads, setReads] = useState<WelcomeReads>(given ?? {});

  useEffect(() => {
    if (given) return;
    let live = true;
    apiRequest<Wallet>('/api/vouchers').then((r) => live && setReads((s) => (r.ok ? { ...s, vouchers: r.data.vouchers } : { ...s, failed: true })));
    readLoyaltyAndAnnounce(shared).then((r) => live && setReads((s) => (r.ok ? { ...s, tier: r.data.member.tier } : { ...s, failed: true })));
    return () => {
      live = false;
    };
    // The reads are made once, when the step opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!user) return null;
  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <DialogHeader className="lg:gap-6">
        {/* The frames wrap the greeting line by line, not balanced as headings are by default. */}
        <DialogTitle className="text-title-24 text-wrap text-neutral-1 lg:text-title-32">{fill(t.title, { name: greetingName(user) })}</DialogTitle>
        <DialogDescription>{t.intro}</DialogDescription>
      </DialogHeader>

      {reads.vouchers?.length ? (
        <ul className="flex flex-col gap-3 lg:gap-6">
          {reads.vouchers.map((voucher) => (
            <li key={voucher.code}>
              <VoucherTicket voucher={voucher} locale={locale} dict={shared.voucherTicket} />
            </li>
          ))}
        </ul>
      ) : null}

      {reads.tier ? (
        <div className="flex items-center gap-2">
          <p className="text-body-14 text-neutral-3">{t.tier}</p>
          <TierTag tier={reads.tier}>{shared.tiers[reads.tier]}</TierTag>
        </div>
      ) : null}

      <FieldError live>
        {reads.failed ? (
          <>
            {t.readFailed}{' '}
            <Link href={`/${locale}/account/vouchers`} prefetch={false} onClick={close} className="underline">
              {t.wallet}
            </Link>
          </>
        ) : null}
      </FieldError>

      {/* Mobile stacks "Mua sắm ngay" first; desktop puts "Xem quyền lợi" on the left, as each frame draws. */}
      <div className="flex flex-col gap-3 lg:flex-row-reverse lg:gap-4">
        <Button type="button" size="lg" data-initial-focus className="w-full lg:flex-1" onClick={leave}>
          {t.shop}
        </Button>
        <Link href={`/${locale}/loyalty`} onClick={close} className={cn(buttonVariants({ variant: 'outline', size: 'lg' }), 'w-full lg:flex-1')}>
          {t.benefits}
        </Link>
      </div>
    </div>
  );
}
