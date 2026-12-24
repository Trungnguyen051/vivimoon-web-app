import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatPhone, formatTime } from '@/lib/utils/format';
import { useSessionStore } from '@/features/session/session-store';
import {
  CHALLENGE, NAME, NEW_PASSWORD, NEW_PHONE, NEW_USER, body, codeField, confirmButton, enter, fail, fillSignUp, ok, open, pluralOf, redLine, renderPopup, resetPopup, signUpButton, toCodeStep, toast,
} from '@/tests/auth-popup';
import { followLegalLine } from '@/tests/follow-legal-line';
import { useAuthStore } from './auth-store';

/**
 * Sign-up and its code step in the pop-up (#349).
 */
const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/vi' }));

beforeEach(() => {
  track.mockClear();
  router.push.mockReset();
  router.refresh.mockReset();
  resetPopup();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the sign-up step', () => {
  it.each(locales)('opens from sign-in\'s "Đăng ký ngay" in the same pop-up, with its three fields, the rule and the footer each width writes, in %s', async (locale) => {
    const dict = renderPopup(locale);
    const dialog = open('sign-in');
    await userEvent.click(within(dialog).getByRole('button', { name: dict.auth.signUpNow }));

    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(within(dialog).getByRole('heading', { name: dict.auth.signUp.title })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByLabelText(dict.auth.name)).toHaveFocus());
    expect(screen.getByLabelText(dict.auth.phone)).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByLabelText(dict.auth.password)).toHaveAttribute('type', 'password');
    expect(within(dialog).getByRole('button', { name: dict.auth.showPassword })).toBeInTheDocument();
    // The rule the schema holds, 8 characters with letters and digits, stated under the password.
    expect(screen.getByLabelText(dict.auth.password)).toHaveAccessibleDescription(fillCount(dict.auth.signUp.passwordRule, 8, locale));
    // Both widths' footers are in the page; CSS shows the one its width writes (checked in the stories).
    for (const text of [dict.auth.signUp.footer.desktop, dict.auth.signUp.footer.mobile]) expect(within(dialog).getByText(text)).toBeInTheDocument();
    for (const name of [/google/i, /apple/i]) expect(within(dialog).queryByRole('button', { name })).not.toBeInTheDocument();
  });

  it.each(locales)('opens the terms and privacy Policy pages from the legal line in %s', async (locale) => {
    renderPopup(locale);
    open('sign-up');
    await followLegalLine(locale);
  });

  it('keeps "Đăng ký" off until the name is filled, the phone has 10 digits and the password meets the rule', async () => {
    const dict = renderPopup();
    open('sign-up');
    expect(signUpButton(dict)).toBeDisabled();
    await fillSignUp(dict);
    expect(signUpButton(dict)).toBeEnabled();
    const [name, phone, password] = [dict.auth.name, dict.auth.phone, dict.auth.password].map((label) => screen.getByLabelText(label));

    // Each field in turn is the only one wrong.
    for (const bad of ['matkhau', 'matkhaux', '12345678']) {
      await userEvent.clear(password);
      await enter(password, bad);
      expect(signUpButton(dict)).toBeDisabled();
    }
    await userEvent.clear(password);
    await enter(password, NEW_PASSWORD);
    await userEvent.type(phone, '{Backspace}');
    expect(signUpButton(dict)).toBeDisabled();
    await userEvent.type(phone, NEW_PHONE.at(-1)!);
    await userEvent.clear(name);
    await userEvent.type(name, '   ');
    expect(signUpButton(dict)).toBeDisabled();
    await enter(name, NAME);
    expect(signUpButton(dict)).toBeEnabled();
  });

  it.each(locales)('shows "phone already registered" under the phone, with the button off, and the footer link signs in with that phone, in %s', async (locale) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'phone_registered', message: 'x', field: 'phone' }, 409)));
    const dict = renderPopup(locale);
    open('sign-up');
    await fillSignUp(dict);
    await userEvent.click(signUpButton(dict));

    const sentence = dict.auth.signUp.phoneRegistered;
    await waitFor(() => expect(redLine()).toHaveTextContent(sentence));
    const line = redLine();
    // As drawn: plain text, no link inside the sentence.
    expect(within(line).queryByRole('button')).toBeNull();
    expect(screen.getByLabelText(dict.auth.phone)).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByLabelText(dict.auth.phone)).toHaveAccessibleDescription(sentence);
    expect(signUpButton(dict)).toBeDisabled();
    // Only the phone is wrong: editing the name leaves it.
    await userEvent.type(screen.getByLabelText(dict.auth.name), 'x');
    expect(line).not.toBeEmptyDOMElement();
    expect(signUpButton(dict)).toBeDisabled();

    await userEvent.click(screen.getByRole('button', { name: dict.auth.signUp.signIn }));
    expect(screen.getByRole('heading', { name: dict.auth.signInTitle })).toBeInTheDocument();
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(NEW_PHONE));
  });

  it('clears "phone already registered" when the phone is edited', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'phone_registered', message: 'x', field: 'phone' }, 409)));
    const dict = renderPopup();
    open('sign-up');
    await fillSignUp(dict);
    await userEvent.click(signUpButton(dict));
    await waitFor(() => expect(redLine()).not.toBeEmptyDOMElement());
    await userEvent.type(screen.getByLabelText(dict.auth.phone), '{Backspace}9');
    expect(redLine()).toBeEmptyDOMElement();
    expect(screen.getByLabelText(dict.auth.phone)).not.toHaveAttribute('aria-invalid');
    expect(signUpButton(dict)).toBeEnabled();
  });

  it('opens sign-in from the footer with the phone typed so far', async () => {
    const dict = renderPopup();
    open('sign-up');
    await fillSignUp(dict, { name: '', password: '' });
    await userEvent.click(screen.getByRole('button', { name: dict.auth.signUp.signIn }));
    expect(screen.getByRole('heading', { name: dict.auth.signInTitle })).toBeInTheDocument();
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(NEW_PHONE));
  });

  it.each(locales)('shows a send lock under the phone with the time the API gave, button off, in %s', async (locale) => {
    const lockedUntil = '2026-12-19T08:30:00.000Z';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'rate_limited', message: 'x', lockedUntil }, 429)));
    const dict = renderPopup(locale);
    open('sign-up');
    await fillSignUp(dict);
    await userEvent.click(signUpButton(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(fill(dict.auth.code.locked, { time: formatTime(lockedUntil, locale) })));
    expect(signUpButton(dict)).toBeDisabled();
  });

  it.each(locales)('says it could not sign up when the answer is anything else, and keeps the button on, in %s', async (locale) => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const dict = renderPopup(locale);
    open('sign-up');
    await fillSignUp(dict);
    await userEvent.click(signUpButton(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.signUp.failed));
    // The failure is not about the phone, so it does not describe the phone.
    expect(screen.getByLabelText(dict.auth.phone)).not.toHaveAttribute('aria-describedby');
    expect(signUpButton(dict)).toBeEnabled();
    expect(screen.queryByRole('heading', { name: dict.auth.code.title })).not.toBeInTheDocument();
  });

  it('sends once on a double press', async () => {
    let answer!: (response: Response) => void;
    const fetchMock = vi.fn().mockReturnValue(new Promise<Response>((resolve) => { answer = resolve; }));
    vi.stubGlobal('fetch', fetchMock);
    const dict = renderPopup();
    open('sign-up');
    await fillSignUp(dict);
    const form = signUpButton(dict).closest('form')!;
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });
    answer(ok(CHALLENGE));
    await screen.findByRole('heading', { name: dict.auth.code.title });
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe('the code step, after sign-up', () => {
  it.each(locales.flatMap((locale) => (['zalo', 'sms'] as const).map((channel) => [locale, channel] as const)))(
    'names the channel the API reported and the phone, with six boxes, the first focused, and "Xác nhận" off until six digits, in %s (%s)',
    async (locale, channel) => {
      const fetchMock = vi.fn().mockResolvedValue(ok({ ...CHALLENGE, channel }));
      const dict = renderPopup(locale);
      await toCodeStep(dict, fetchMock);

      expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/register');
      expect(body(fetchMock, 0)).toEqual({ name: NAME, phone: NEW_PHONE, password: NEW_PASSWORD });
      expect(screen.getByText(fill(dict.auth.code.sent, { length: 6, channel: dict.auth.code.channels[channel], phone: '0938 123 123' }))).toBeInTheDocument();
      // One field, however many boxes are drawn: the phone's autofill and its number keyboard go to it.
      const field = codeField(dict);
      expect(screen.getAllByRole('textbox')).toEqual([field]);
      await waitFor(() => expect(field).toHaveFocus());
      expect(field).toHaveAttribute('autocomplete', 'one-time-code');
      expect(field).toHaveAttribute('inputmode', 'numeric');
      expect(screen.getByText(pluralOf(locale, dict.auth.code.seconds, 60))).toBeInTheDocument();

      await userEvent.keyboard('12345');
      expect(confirmButton(dict)).toBeDisabled();
      await userEvent.keyboard('6');
      expect(field).toHaveValue('123456');
      expect(confirmButton(dict)).toBeEnabled();
      // Nothing is signed in, and no account asked for, before the code is verified.
      expect(fetchMock).toHaveBeenCalledOnce();
      expect(useSessionStore.getState().status).toBe('anonymous');
    },
  );

  it.each(locales)('shows the box with the code only when the API sends one, which it does in mock mode only, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toCodeStep(dict, vi.fn().mockResolvedValue(ok({ ...CHALLENGE, devCode: '482913' })));
    expect(screen.getByText(fill(dict.auth.code.devCode, { code: '482913' }))).toBeInTheDocument();

    act(() => useAuthStore.getState().close());
    await toCodeStep(dict, vi.fn().mockResolvedValue(ok(CHALLENGE)));
    expect(screen.queryByText(/482913/)).not.toBeInTheDocument();
  });

  it('returns to sign-up with every field as it was on "Đổi số điện thoại"', async () => {
    const dict = renderPopup();
    await toCodeStep(dict, vi.fn().mockResolvedValue(ok(CHALLENGE)));
    await userEvent.click(screen.getByRole('button', { name: dict.auth.code.changePhone }));

    expect(screen.getByRole('heading', { name: dict.auth.signUp.title })).toBeInTheDocument();
    expect(screen.getByLabelText(dict.auth.name)).toHaveValue(NAME);
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(NEW_PHONE));
    expect(screen.getByLabelText(dict.auth.password)).toHaveValue(NEW_PASSWORD);
    expect(signUpButton(dict)).toBeEnabled();
  });

  it.each(locales)('signs the shopper in on a verified code and goes on to complete profile in the same pop-up, in %s', async (locale) => {
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(ok({ kind: 'session', user: NEW_USER }));
    const dict = renderPopup(locale);
    await toCodeStep(dict, fetchMock);
    const dialog = screen.getByRole('dialog');
    await userEvent.keyboard('123456');
    await userEvent.click(confirmButton(dict));

    expect(await screen.findByRole('heading', { name: fill(dict.auth.completeProfile.title, { name: NAME }) })).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBe(dialog);
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/otp/verify');
    expect(body(fetchMock, 1)).toEqual({ otpId: CHALLENGE.otpId, code: '123456' });
    expect(useSessionStore.getState()).toMatchObject({ user: NEW_USER, status: 'authenticated' });
    // Google is told how, not who; a sign-up is no sign-in as well.
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'sign_up', params: { method: 'phone' } });
    // Nothing ends yet: no toast, no refresh, until the pop-up is left.
    expect(toast()).toBeUndefined();
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it('verifies once on a double press', async () => {
    let answer!: (response: Response) => void;
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockReturnValueOnce(new Promise<Response>((resolve) => { answer = resolve; }));
    const dict = renderPopup();
    await toCodeStep(dict, fetchMock);
    await userEvent.keyboard('123456');
    const form = confirmButton(dict).closest('form')!;
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });
    answer(ok({ kind: 'session', user: NEW_USER }));
    await screen.findByRole('heading', { name: fill(dict.auth.completeProfile.title, { name: NAME }) });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each(locales.flatMap((locale) => [1, 4].map((triesLeft) => [locale, triesLeft] as const)))(
    'shows a wrong code as the red line with the tries left, keeping the countdown instead of the resend row, in %s (%i left)',
    async (locale, triesLeft) => {
      const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(fail({ code: 'wrong_code', message: 'x', triesLeft }, 401));
      const dict = renderPopup(locale);
      await toCodeStep(dict, fetchMock);
      await userEvent.keyboard('000000');
      await userEvent.click(confirmButton(dict));

      await waitFor(() => expect(redLine()).toHaveTextContent(pluralOf(locale, dict.auth.code.wrongCode, triesLeft)));
      expect(codeField(dict)).toHaveAccessibleDescription(redLine().textContent!);
      expect(screen.getByRole('heading', { name: dict.auth.code.title })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: dict.auth.code.resend })).not.toBeInTheDocument();
      expect(screen.getByText(dict.auth.code.resendAfter, { exact: false })).toBeInTheDocument();
      expect(useSessionStore.getState().status).toBe('anonymous');
      // Editing the code clears the line.
      await userEvent.type(codeField(dict), '{Backspace}');
      expect(redLine()).toBeEmptyDOMElement();
    },
  );

  it('takes a code that arrives at once, pasted or filled in, dropping anything that is not a digit', async () => {
    const dict = renderPopup();
    await toCodeStep(dict, vi.fn().mockResolvedValue(ok(CHALLENGE)));
    const field = codeField(dict);
    fireEvent.paste(field, { clipboardData: { getData: () => '65-43 21' } });
    expect(field).toHaveValue('654321');
    // Over a code already there.
    fireEvent.paste(field, { clipboardData: { getData: () => '123 456' } });
    expect(field).toHaveValue('123456');
    fireEvent.change(field, { target: { value: '' } });
    fireEvent.change(field, { target: { value: '482913' } });
    expect(field).toHaveValue('482913');
    expect(confirmButton(dict)).toBeEnabled();
  });

  it('leaves the code and the red line as they are when what is pasted holds no digit', async () => {
    const dict = renderPopup();
    await toCodeStep(dict, vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(fail({ code: 'wrong_code', message: 'x', triesLeft: 4 }, 401)));
    const field = codeField(dict);
    await userEvent.keyboard('123456');
    await userEvent.click(confirmButton(dict));
    await waitFor(() => expect(redLine()).not.toBeEmptyDOMElement());

    field.focus();
    fireEvent.paste(field, { clipboardData: { getData: () => 'xin chào' } });
    expect(field).toHaveValue('123456');
    expect(redLine()).toHaveTextContent(pluralOf('vi', dict.auth.code.wrongCode, 4));
  });

  it('puts a paste shorter than a code where the caret is, over the digits selected there', async () => {
    const dict = renderPopup();
    await toCodeStep(dict, vi.fn().mockResolvedValue(ok(CHALLENGE)));
    const field = codeField(dict);
    await userEvent.keyboard('12');
    fireEvent.paste(field, { clipboardData: { getData: () => '3-4' } });
    expect(field).toHaveValue('1234');
    field.setSelectionRange(1, 2);
    fireEvent.paste(field, { clipboardData: { getData: () => '9' } });
    expect(field).toHaveValue('1934');
  });
});

describe('a verified code that does not end sign-up', () => {
  it.each(locales)('shows the failure line and keeps the step, in %s', async (locale) => {
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(ok({ kind: 'reset', resetToken: 'rst-1' }));
    const dict = renderPopup(locale);
    await toCodeStep(dict, fetchMock);
    await userEvent.keyboard('123456');
    await userEvent.click(confirmButton(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.code.failed));
    expect(screen.getByRole('heading', { name: dict.auth.code.title })).toBeInTheDocument();
    expect(useSessionStore.getState().status).toBe('anonymous');
    expect(track).not.toHaveBeenCalled();
  });
});

describe('closing during sign-up', () => {
  it.each(['sign-up', 'otp'] as const)('at %s shows the red toast and asks for no account', async (step) => {
    const fetchMock = vi.fn().mockResolvedValue(ok(CHALLENGE));
    const dict = renderPopup();
    if (step === 'otp') await toCodeStep(dict, fetchMock);
    else {
      vi.stubGlobal('fetch', fetchMock);
      open('sign-up');
      await fillSignUp(dict);
    }
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast()).toMatchObject({ tone: 'error', message: dict.auth.signInFailed });
    // The account is made only by a verified code (the auth mock's test); none was sent.
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/auth/otp/verify');
    expect(useSessionStore.getState().status).toBe('anonymous');
  });
});
