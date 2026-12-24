import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { fill, fillCount } from '@/lib/i18n/fill';
import { formatPhone, formatTime } from '@/lib/utils/format';
import { useSessionStore } from '@/features/session/session-store';
import { CHALLENGE, PHONE, USER, body, confirmButton, fail, ok, open, pluralOf, redLine, renderPopup, resetPopup, toast, type Dict } from '@/tests/auth-popup';
import { openAuth, useAuthStore } from './auth-store';

/**
 * Forgot password → code → new password, in the pop-up (#351).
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

const RESET_TOKEN = 'rst-1';
const NEW_SECRET = 'matkhau2';
const sendCodeButton = (dict: Dict) => screen.getByRole('button', { name: dict.auth.forgot.submit });
const updateButton = (dict: Dict) => screen.getByRole('button', { name: dict.auth.reset.submit });
const newPassword = (dict: Dict) => screen.getByLabelText(dict.auth.reset.password);
const confirmPassword = (dict: Dict) => screen.getByLabelText(dict.auth.reset.confirm);

/** Opens forgot password with the phone carried over, sends it, and waits for the code step. */
async function toResetCode(dict: Dict, fetchMock: ReturnType<typeof vi.fn>, options: Parameters<typeof openAuth>[1] = {}) {
  vi.stubGlobal('fetch', fetchMock);
  open('forgot-password', { phone: PHONE, ...options });
  await userEvent.click(sendCodeButton(dict));
  await screen.findByRole('heading', { name: dict.auth.code.title });
}

/** …then types the code and waits for the new-password step. */
async function toNewPassword(dict: Dict, fetchMock: ReturnType<typeof vi.fn>, options: Parameters<typeof openAuth>[1] = {}) {
  await toResetCode(dict, fetchMock, options);
  await userEvent.keyboard('123456');
  await userEvent.click(confirmButton(dict));
  await screen.findByRole('heading', { name: dict.auth.reset.title });
}

/** Fills both new-password fields at once, as a password manager would; typing key by key is the mismatch tests' business. */
async function pastePasswords(dict: Dict, password = NEW_SECRET, confirm = password) {
  await userEvent.click(newPassword(dict));
  await userEvent.paste(password);
  await userEvent.click(confirmPassword(dict));
  await userEvent.paste(confirm);
}

describe('the forgot-password step', () => {
  it.each(locales)('opens from sign-in\'s "Quên mật khẩu?" with the typed phone, "Quay lại đăng nhập" on top going back with it, in %s', async (locale) => {
    const dict = renderPopup(locale);
    const dialog = open('sign-in');
    await userEvent.type(screen.getByLabelText(dict.auth.phone), PHONE);
    await userEvent.click(within(dialog).getByRole('button', { name: dict.auth.forgotPassword }));

    expect(screen.getByRole('dialog')).toBe(dialog);
    const heading = within(dialog).getByRole('heading', { name: dict.auth.forgot.title });
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(PHONE));
    await waitFor(() => expect(screen.getByLabelText(dict.auth.phone)).toHaveFocus());
    expect(screen.getByLabelText(dict.auth.phone)).toHaveAttribute('inputmode', 'numeric');
    expect(within(dialog).getByText(dict.auth.forgot.helper)).toBeInTheDocument();
    const back = within(dialog).getByRole('button', { name: dict.auth.forgot.backToSignIn });
    expect(back.compareDocumentPosition(heading) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(useAuthStore.getState().isOpen).toBe(true);

    await userEvent.click(back);
    expect(within(dialog).getByRole('heading', { name: dict.auth.signInTitle })).toBeInTheDocument();
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(PHONE));
    expect(toast()).toBeUndefined();
  });

  it('keeps "Gửi mã OTP" off until the phone has 10 digits, so nothing is sent before', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    const dict = renderPopup();
    open('forgot-password');

    expect(sendCodeButton(dict)).toBeDisabled();
    await userEvent.type(screen.getByLabelText(dict.auth.phone), PHONE.slice(0, -1));
    expect(sendCodeButton(dict)).toBeDisabled();
    await userEvent.type(screen.getByLabelText(dict.auth.phone), PHONE.at(-1)!);
    expect(sendCodeButton(dict)).toBeEnabled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it.each(locales)('says a phone has no account under the field, with the button off and "Đăng ký ngay" opening sign-up with the phone, in %s', async (locale) => {
    const fetchMock = vi.fn().mockResolvedValue(fail({ code: 'no_account', message: 'x', field: 'identifier' }, 404));
    vi.stubGlobal('fetch', fetchMock);
    const dict = renderPopup(locale);
    open('forgot-password', { phone: PHONE });
    await userEvent.click(sendCodeButton(dict));

    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.forgot.noAccount));
    const phone = screen.getByLabelText(dict.auth.phone);
    expect(phone).toHaveAttribute('aria-invalid', 'true');
    expect(phone).toHaveAccessibleDescription(dict.auth.forgot.noAccount);
    expect(sendCodeButton(dict)).toBeDisabled();
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/otp/request');
    expect(body(fetchMock, 0)).toEqual({ identifier: PHONE, purpose: 'reset' });

    await userEvent.click(screen.getByRole('button', { name: dict.auth.signUpNow }));
    expect(screen.getByRole('heading', { name: dict.auth.signUp.title })).toBeInTheDocument();
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(PHONE));
  });

  it('clears "no account" when the phone is edited', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'no_account', message: 'x' }, 404)));
    const dict = renderPopup();
    open('forgot-password', { phone: PHONE });
    await userEvent.click(sendCodeButton(dict));
    await waitFor(() => expect(redLine()).not.toBeEmptyDOMElement());

    await userEvent.type(screen.getByLabelText(dict.auth.phone), '{Backspace}7');
    expect(redLine()).toBeEmptyDOMElement();
    expect(screen.getByLabelText(dict.auth.phone)).not.toHaveAttribute('aria-invalid');
    expect(sendCodeButton(dict)).toBeEnabled();
    expect(screen.queryByRole('button', { name: dict.auth.signUpNow })).not.toBeInTheDocument();
  });

  it.each(locales)('shows a send lock with the API\'s time and keeps the button off, and any other failure as a retryable line, in %s', async (locale) => {
    const lockedUntil = '2026-12-19T08:30:00.000Z';
    vi.stubGlobal('fetch', vi.fn()
      .mockResolvedValueOnce(fail({ code: 'rate_limited', message: 'x', lockedUntil }, 429))
      .mockResolvedValueOnce(fail({ code: 'internal_error', message: 'x' }, 500)));
    const dict = renderPopup(locale);
    open('forgot-password', { phone: PHONE });
    await userEvent.click(sendCodeButton(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(fill(dict.auth.code.locked, { time: formatTime(lockedUntil, locale) })));
    expect(sendCodeButton(dict)).toBeDisabled();

    open('forgot-password', { phone: PHONE });
    await userEvent.click(sendCodeButton(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.code.sendFailed));
    expect(sendCodeButton(dict)).toBeEnabled();
  });
});

describe('the code step, after forgot password', () => {
  it.each(locales)('is the shared step for the phone, and "Đổi số điện thoại" comes back to forgot password with it, in %s', async (locale) => {
    const fetchMock = vi.fn().mockResolvedValue(ok(CHALLENGE));
    const dict = renderPopup(locale);
    await toResetCode(dict, fetchMock);

    expect(body(fetchMock, 0)).toEqual({ identifier: PHONE, purpose: 'reset' });
    expect(screen.getByText(fill(dict.auth.code.sent, { length: 6, channel: dict.auth.code.channels.zalo, phone: formatPhone(PHONE) }))).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: dict.auth.code.changePhone }));
    expect(screen.getByRole('heading', { name: dict.auth.forgot.title })).toBeInTheDocument();
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(PHONE));
  });

  it('asks for a new code with the reset purpose', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(ok({ ...CHALLENGE, otpId: 'o2', channel: 'sms' }));
    const dict = renderPopup();
    await toResetCode(dict, fetchMock);
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    fireEvent.click(screen.getByRole('button', { name: dict.auth.code.viaSms }));
    await screen.findByText(pluralOf('vi', dict.auth.code.seconds, 60));
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/otp/request');
    expect(body(fetchMock, 1)).toEqual({ identifier: PHONE, purpose: 'reset', channel: 'sms' });
    vi.useRealTimers();
  });

  it('keeps the step on a wrong code, and on a verified code that is not a reset', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(ok(CHALLENGE))
      .mockResolvedValueOnce(fail({ code: 'wrong_code', message: 'x', triesLeft: 4 }, 401))
      .mockResolvedValueOnce(ok({ kind: 'session', user: USER }));
    const dict = renderPopup();
    await toResetCode(dict, fetchMock);
    await userEvent.keyboard('000000');
    await userEvent.click(confirmButton(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(pluralOf('vi', dict.auth.code.wrongCode, 4)));

    await userEvent.click(confirmButton(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.code.failed));
    expect(screen.getByRole('heading', { name: dict.auth.code.title })).toBeInTheDocument();
    expect(useSessionStore.getState().status).toBe('anonymous');
  });
});

describe('the new-password step', () => {
  /** The first field's red line; the second field has its own, for a mismatch. */
  const passwordLine = () => within(screen.getByRole('dialog')).getAllByRole('alert')[0];
  const RESET_ANSWERS = () => vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(ok({ kind: 'reset', resetToken: RESET_TOKEN }));

  it.each(locales)('has two fields with eyes and the rule, "Cập nhật mật khẩu" off until both match a valid password, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toNewPassword(dict, RESET_ANSWERS());

    const dialog = screen.getByRole('dialog');
    for (const field of [newPassword(dict), confirmPassword(dict)]) expect(field).toHaveAttribute('type', 'password');
    expect(within(dialog).getAllByRole('button', { name: dict.auth.showPassword })).toHaveLength(2);
    expect(newPassword(dict)).toHaveAccessibleDescription(fillCount(dict.auth.signUp.passwordRule, 8, locale));
    await waitFor(() => expect(newPassword(dict)).toHaveFocus());
    expect(within(dialog).getByRole('button', { name: dict.auth.forgot.backToSignIn })).toBeInTheDocument();

    expect(updateButton(dict)).toBeDisabled();
    // Letters only breaks the schema's rule, however well the two agree.
    await pastePasswords(dict, 'matkhauu');
    expect(updateButton(dict)).toBeDisabled();
    await userEvent.clear(newPassword(dict));
    await userEvent.clear(confirmPassword(dict));
    await pastePasswords(dict, NEW_SECRET, NEW_SECRET.slice(0, -1));
    expect(updateButton(dict)).toBeDisabled();
    await userEvent.type(confirmPassword(dict), NEW_SECRET.at(-1)!);
    expect(updateButton(dict)).toBeEnabled();
  });

  it.each(locales)('shows a mismatch under the second field when it loses focus, not while typing, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toNewPassword(dict, RESET_ANSWERS());
    await userEvent.type(newPassword(dict), NEW_SECRET);
    await userEvent.type(confirmPassword(dict), 'matkhau');
    expect(screen.queryByText(dict.auth.reset.mismatch)).not.toBeInTheDocument();

    await userEvent.tab();
    expect(screen.getByText(dict.auth.reset.mismatch)).toBeInTheDocument();
    expect(confirmPassword(dict)).toHaveAttribute('aria-invalid', 'true');
    expect(confirmPassword(dict)).toHaveAccessibleDescription(dict.auth.reset.mismatch);
    expect(updateButton(dict)).toBeDisabled();

    // Editing the second field clears it until it loses focus again.
    await userEvent.type(confirmPassword(dict), '2');
    expect(screen.queryByText(dict.auth.reset.mismatch)).not.toBeInTheDocument();
    expect(updateButton(dict)).toBeEnabled();
  });

  it.each(locales)('signs the shopper in on a new password: session set, pop-up closed, page refreshed, green toast, in %s', async (locale) => {
    const fetchMock = RESET_ANSWERS().mockResolvedValueOnce(ok({ user: USER }));
    const dict = renderPopup(locale);
    await toNewPassword(dict, fetchMock);
    await pastePasswords(dict);
    await userEvent.click(updateButton(dict));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(fetchMock.mock.calls[2][0]).toBe('/api/auth/password/reset');
    expect(body(fetchMock, 2)).toEqual({ resetToken: RESET_TOKEN, newPassword: NEW_SECRET });
    expect(useSessionStore.getState()).toMatchObject({ user: USER, status: 'authenticated' });
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'login', params: { method: 'phone' } });
    expect(screen.getByText(dict.auth.reset.done).closest('[aria-live="polite"]')).not.toBeNull();
  });

  it('a member who changes their password was signed in already: no sign-in is counted', async () => {
    const dict = renderPopup();
    act(() => useSessionStore.getState().setUser(USER));
    await toNewPassword(dict, RESET_ANSWERS().mockResolvedValueOnce(ok({ user: USER })));
    await pastePasswords(dict);
    await userEvent.click(updateButton(dict));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(track).not.toHaveBeenCalled();
  });

  it('goes to next after a new password, when the pop-up was opened with one', async () => {
    const dict = renderPopup();
    await toNewPassword(dict, RESET_ANSWERS().mockResolvedValueOnce(ok({ user: USER })), { next: '/vi/account/orders' });
    await pastePasswords(dict);
    await userEvent.click(updateButton(dict));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/vi/account/orders'));
  });

  it.each(locales)('shows "same as the old password" under the first field, cleared by editing it, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toNewPassword(dict, RESET_ANSWERS().mockResolvedValueOnce(fail({ code: 'same_password', message: 'x', field: 'newPassword' }, 409)));
    await pastePasswords(dict);
    await userEvent.click(updateButton(dict));

    await waitFor(() => expect(passwordLine()).toHaveTextContent(dict.auth.reset.samePassword));
    expect(newPassword(dict)).toHaveAttribute('aria-invalid', 'true');
    expect(newPassword(dict)).toHaveAccessibleDescription(`${fillCount(dict.auth.signUp.passwordRule, 8, locale)} ${dict.auth.reset.samePassword}`);
    expect(updateButton(dict)).toBeDisabled();
    expect(useSessionStore.getState().status).toBe('anonymous');

    await userEvent.type(newPassword(dict), '3');
    expect(passwordLine()).toBeEmptyDOMElement();
    expect(newPassword(dict)).not.toHaveAttribute('aria-invalid');
  });

  it.each(locales)('shows any other refusal as a retryable line, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toNewPassword(dict, RESET_ANSWERS().mockResolvedValueOnce(fail({ code: 'unauthorized', message: 'x' }, 401)));
    await pastePasswords(dict);
    await userEvent.click(updateButton(dict));
    await waitFor(() => expect(passwordLine()).toHaveTextContent(dict.auth.reset.failed));
    expect(updateButton(dict)).toBeEnabled();
  });

  it('sends once on a double press', async () => {
    let answer!: (response: Response) => void;
    const fetchMock = RESET_ANSWERS().mockReturnValueOnce(new Promise<Response>((resolve) => { answer = resolve; }));
    const dict = renderPopup();
    await toNewPassword(dict, fetchMock);
    await pastePasswords(dict);
    const form = updateButton(dict).closest('form')!;
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });
    answer(ok({ user: USER }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});

describe('closing during forgot password', () => {
  it.each(['forgot-password', 'otp', 'new-password'] as const)('at %s shows the red toast and signs nobody in', async (step) => {
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(ok({ kind: 'reset', resetToken: RESET_TOKEN }));
    const dict = renderPopup();
    if (step === 'forgot-password') {
      vi.stubGlobal('fetch', fetchMock);
      open('forgot-password', { phone: PHONE });
    } else if (step === 'otp') await toResetCode(dict, fetchMock);
    else await toNewPassword(dict, fetchMock);
    expect(useAuthStore.getState().step).toBe(step);
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast()).toMatchObject({ tone: 'error', message: dict.auth.signInFailed });
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/auth/password/reset');
    expect(useSessionStore.getState().status).toBe('anonymous');
  });
});
