import { expect, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import type { OtpChallenge } from '@/lib/api/schemas/auth';
import { AuthPopup } from '@/features/auth/auth-popup';
import { openAuth, useAuthStore } from '@/features/auth/auth-store';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { useToastStore } from '@/features/toast/toast-store';
import { atWidth } from './at-width';

/**
 * For tests that follow a control to the pop-up (spec #343, "Entry points"): the one pop-up, as
 * the locale layout mounts it beside the page. Its router comes from the test's own
 * `next/navigation` mock, which needs `push`, `refresh` and `usePathname`.
 */
export function AuthPopupMount({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />;
}

/** The pop-up the control opened; its name is the step's title. */
export const authDialog = () => screen.findByRole('dialog');

/** Fills a field at once, as a paste or a password manager would; typing key by key is for the tests about keys. */
export async function enter(field: HTMLElement, text: string) {
  await userEvent.click(field);
  await userEvent.paste(text);
}

/** Signs in through the open pop-up's sign-in step, as a shopper would; the test's fetch answers the request. */
export async function signInThroughPopup(locale: Locale, phone: string, password = 'vivimoon123') {
  const dict = getDictionary(locale).auth;
  const dialog = within(await authDialog());
  await enter(dialog.getByLabelText(dict.phone), phone);
  await enter(dialog.getByLabelText(dict.password), password);
  await userEvent.click(dialog.getByRole('button', { name: dict.submitSignIn }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}

/*
 * The pop-up's own tests (one file per step under features/auth): the pop-up with the real
 * dictionary and a mocked network, opened through the store and driven as a shopper would
 * (spec #343, "Testing Decisions"). Each file mocks `next/navigation` with its own router.
 */
export type Dict = ReturnType<typeof getDictionary>;

export const USER = { id: 'u-003', name: 'Phạm Minh Anh', phone: '0901234567' };
export const PHONE = '0901234567';
export const NAME = 'Nguyễn Minh Anh';
export const NEW_PHONE = '0938123123';
export const NEW_PASSWORD = 'matkhau1';
export const NEW_USER = { id: 'u-9', name: NAME, phone: NEW_PHONE };
export const CHALLENGE: OtpChallenge = { otpId: 'o1', expiresAt: '2026-12-19T08:30:00.000Z', channel: 'zalo' };

export function ok(data: unknown) {
  return new Response(JSON.stringify({ ok: true, data }), { status: 200, headers: { 'content-type': 'application/json' } });
}
export function fail(error: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify({ ok: false, error }), { status, headers: { 'content-type': 'application/json' } });
}

/** Every pop-up test starts closed, signed out, with no toast, on desktop. */
export function resetPopup() {
  useAuthStore.setState({ isOpen: false, step: 'sign-in', phone: undefined, next: undefined, leaveTo: undefined });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useToastStore.setState({ toast: null, open: false });
  atWidth(true);
}

/** The pop-up and the toast host, as the locale layout mounts them. */
export function PopupAndToasts({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return (
    <>
      <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />
      <ToastHost closeLabel={dict.common.close} />
    </>
  );
}

export function renderPopup(locale: Locale = 'vi') {
  render(<PopupAndToasts locale={locale} />);
  return getDictionary(locale);
}

export function open(...args: Parameters<typeof openAuth>) {
  act(() => openAuth(...args));
  return screen.getByRole('dialog');
}

export const toast = () => useToastStore.getState();
/** The step's one red line: a live region in the pop-up from the start, empty until a refusal. */
export const redLine = () => within(screen.getByRole('dialog')).getByRole('alert');
export const body = (fetchMock: ReturnType<typeof vi.fn>, call: number) => JSON.parse(fetchMock.mock.calls[call][1].body);
export const pluralOf = (locale: Locale, forms: { one: string; other: string }, count: number) =>
  fill(new Intl.PluralRules(locale === 'vi' ? 'vi-VN' : 'en-US').select(count) === 'one' ? forms.one : forms.other, { count });

export const confirmButton = (dict: Dict) => screen.getByRole('button', { name: dict.auth.code.submit });
export const box = (dict: Dict, n: number) => screen.getByLabelText(fill(dict.auth.otpDigit, { n }));
export const signUpButton = (dict: Dict) => screen.getByRole('button', { name: dict.auth.signUp.submit });

export async function fillSignUp(dict: Dict, { name = NAME, phone = NEW_PHONE, password = NEW_PASSWORD } = {}) {
  if (name) await enter(screen.getByLabelText(dict.auth.name), name);
  if (phone) await enter(screen.getByLabelText(dict.auth.phone), phone);
  if (password) await enter(screen.getByLabelText(dict.auth.password), password);
}

/** Opens sign-up, fills it, sends it, and waits for the code step. */
export async function toCodeStep(dict: Dict, fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('fetch', fetchMock);
  open('sign-up');
  await fillSignUp(dict);
  await userEvent.click(signUpButton(dict));
  await screen.findByRole('heading', { name: dict.auth.code.title });
}
