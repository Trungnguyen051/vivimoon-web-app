'use client';
import { createContext, useContext, type ReactNode } from 'react';
import { PageTop } from '@/components/layout/page-top';
import { PageTransition } from '@/components/layout/page-transition';

type AccountPage = 'profile' | 'addresses' | 'favorites' | 'vouchers' | 'orders' | 'order';
type Outlines = Partial<Record<AccountPage, ReactNode>>;

const OutlinesContext = createContext<Outlines>({});

/**
 * Hands the outlines down from a layout. Next gives a `loading.tsx` no params, so it knows neither the language nor the order;
 * the layout above it does, and the title stands on the screen as early as before (spec #585).
 *
 * @summary Hands an account page's outline from its layout down to `AccountLoading`.
 */
export function AccountOutlines({ value, children }: { value: Outlines; children: ReactNode }) {
  return <OutlinesContext value={value}>{children}</OutlinesContext>;
}

/**
 * The loading screen of an account page: the outline its layout handed down.
 *
 * @summary What each account `loading.tsx` draws; the outlines themselves are in `account-outlines.tsx`.
 */
export function AccountLoading({ page }: { page: AccountPage }) {
  const outline = useContext(OutlinesContext)[page];
  return (
    <PageTransition>
      {/* The page's own part starts below the frame's top: without it a tap from a little way down keeps that place (#607). */}
      <PageTop />
      {outline}
    </PageTransition>
  );
}
