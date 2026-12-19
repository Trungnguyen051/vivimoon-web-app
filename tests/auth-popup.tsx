import { expect } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { AuthPopup } from '@/features/auth/auth-popup';

/**
 * For tests that follow a control to the pop-up (spec #343, "Entry points"): the one pop-up, as
 * the locale layout mounts it beside the page. Its router comes from the test's own
 * `next/navigation` mock, which needs `push` and `refresh`.
 */
export function AuthPopupMount({ locale }: { locale: Locale }) {
  const dict = getDictionary(locale);
  return <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />;
}

/** The pop-up the control opened; its name is the step's title. */
export const authDialog = () => screen.findByRole('dialog');

/** Signs in through the open pop-up's sign-in step, as a shopper would; the test's fetch answers the request. */
export async function signInThroughPopup(locale: Locale, phone: string, password = 'vivimoon123') {
  const dict = getDictionary(locale).auth;
  const dialog = within(await authDialog());
  await userEvent.type(dialog.getByLabelText(dict.phone), phone);
  await userEvent.type(dialog.getByLabelText(dict.password), password);
  await userEvent.click(dialog.getByRole('button', { name: dict.submitSignIn }));
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
}
