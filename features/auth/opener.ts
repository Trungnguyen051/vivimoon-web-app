import { notFound, redirect } from 'next/navigation';
import { homePath, isLocale } from '@/lib/i18n/config';
import { firstParam } from '@/lib/utils/search-params';
import type { AuthStep } from './auth-store';

/** The steps the three old addresses open, each at the address of its name (spec #343, "Entry points"). */
export const OPENER_STEPS = ['sign-in', 'sign-up', 'forgot-password'] as const satisfies readonly AuthStep[];
export type OpenerStep = (typeof OPENER_STEPS)[number];

/** The query key Home carries the step in. */
export const OPENER_PARAM = 'auth';
/** The query key `next` rides in beside the step. */
export const NEXT_PARAM = 'next';

export const isOpenerStep = (value: string | null): value is OpenerStep => OPENER_STEPS.some((step) => step === value);

export type OpenerPageProps = {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

/**
 * What an old address's page does: send the visitor to Home with the step, and `next` if given,
 * in the query, where `AuthOpener` opens it (ADR 0030). The pop-up has no address of its own.
 */
export async function openerRedirect(step: OpenerStep, { params, searchParams }: OpenerPageProps): Promise<never> {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = new URLSearchParams({ [OPENER_PARAM]: step });
  const next = firstParam((await searchParams)[NEXT_PARAM]);
  if (next) query.set(NEXT_PARAM, next);
  redirect(`${homePath(locale)}?${query}`);
}
