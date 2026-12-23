'use client';
import Link from 'next/link';
import type { ApiError } from '@/lib/api/schemas/common';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { policyPath } from '@/lib/support/policy-path';
import { cn } from '@/lib/utils/cn';
import { formatTime } from '@/lib/utils/format';
import { buttonVariants } from '@/components/ui/button';
import { useAuthStore } from './auth-store';

/** What a greeting calls the member: the short name the API supplies, the full name otherwise (spec #343). */
export const greetingName = (user: { name: string; shortName?: string }) => user.shortName ?? user.name;

/** A lock's red line with the time the API gave (`rate_limited` with `lockedUntil`), in the step's own words; `undefined` for any other refusal. */
export function lockedLine(error: ApiError, locale: Locale, template: string): string | undefined {
  return error.code === 'rate_limited' && error.lockedUntil ? fill(template, { time: formatTime(error.lockedUntil, locale) }) : undefined;
}

/** The kit's small text link, for the pop-up's in-step moves ("Đăng ký ngay", "Đổi số điện thoại"). */
export const linkClass = cn(buttonVariants({ variant: 'link', size: 'sm' }));

/**
 * @summary The legal line at the foot of a pop-up step, linking the terms and privacy Policy pages; outside the pop-up, link the Policy pages directly.
 *
 * The links are the Policy pages' (ADR 0032) and close the pop-up quietly, since the shopper is
 * reading on rather than giving up. `before` is the step's own opening words.
 */
export function LegalLine({ locale, dict, before }: { locale: Locale; dict: Dictionary['auth']; before: string }) {
  const close = useAuthStore((s) => s.close);
  return (
    <p className="text-center text-body-12 text-neutral-3 lg:text-body-14">
      {before}
      <Link href={policyPath(locale, 'terms')} onClick={close} className="text-neutral-1 underline">
        {dict.legal.terms}
      </Link>
      {dict.legal.between}
      <Link href={policyPath(locale, 'privacy')} onClick={close} className="text-neutral-1 underline">
        {dict.legal.privacy}
      </Link>
      {dict.legal.after}
    </p>
  );
}
