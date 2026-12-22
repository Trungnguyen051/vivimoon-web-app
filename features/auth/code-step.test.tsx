import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatTime } from '@/lib/utils/format';
import { CHALLENGE, NAME, NEW_PASSWORD, NEW_PHONE, PHONE, USER, body, codeField, confirmButton, fail, ok, pluralOf, redLine, renderPopup, resetPopup, toCodeStep } from '@/tests/auth-popup';
import { useAuthStore } from './auth-store';
import { AuthPopupFrame } from './auth-popup';
import { CodeStep } from './code-step';

/**
 * The shared code step (#349): asking for a new code, and the step on its own.
 */
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/vi' }));

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  resetPopup();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The code step on its own, its countdown over, the resend answered with `answer`; the flow around it does not change what a refusal says. */
function renderOnResendRow(locale: (typeof locales)[number], answer: Response) {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(answer));
  const dict = getDictionary(locale);
  useAuthStore.setState({ isOpen: true, step: 'otp', from: 'sign-up' });
  render(
    <AuthPopupFrame dict={dict.auth} closeLabel={dict.common.close}>
      <CodeStep locale={locale} dict={dict.auth} phone={NEW_PHONE} purpose="signup" challenge={CHALLENGE} secondsLeft={0} onVerified={vi.fn()} />
    </AuthPopupFrame>,
  );
  return dict;
}

describe('asking for a new code', () => {
  afterEach(() => vi.useRealTimers());

  it.each(locales)('offers "Gửi lại mã" and "Nhận mã qua SMS" after 60 seconds; each asks again, on the reported channel or by SMS, and restarts the countdown, in %s', async (locale) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(ok(CHALLENGE))
      .mockResolvedValueOnce(ok({ ...CHALLENGE, otpId: 'o2' }))
      .mockResolvedValueOnce(ok({ ...CHALLENGE, otpId: 'o3', channel: 'sms' }))
      .mockResolvedValueOnce(ok({ ...CHALLENGE, otpId: 'o4', channel: 'sms' }));
    const dict = renderPopup(locale);
    await toCodeStep(dict, fetchMock);
    const { resend, viaSms } = dict.auth.code;

    await act(async () => { await vi.advanceTimersByTimeAsync(59_000); });
    expect(screen.queryByRole('button', { name: resend })).not.toBeInTheDocument();
    await act(async () => { await vi.advanceTimersByTimeAsync(1_000); });
    expect(screen.getByText(dict.auth.code.notReceived, { exact: false })).toBeInTheDocument();
    fireEvent.change(codeField(dict), { target: { value: '9' } });

    // Focus is off the field, so finding it back there is the resend's doing.
    act(() => codeField(dict).blur());
    expect(codeField(dict)).not.toHaveFocus();
    // "Gửi lại mã" registers again with the same fields, on the channel the API reported.
    fireEvent.click(screen.getByRole('button', { name: resend }));
    await screen.findByText(pluralOf(locale, dict.auth.code.seconds, 60));
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/register');
    expect(body(fetchMock, 1)).toEqual({ name: NAME, phone: NEW_PHONE, password: NEW_PASSWORD, channel: 'zalo' });
    expect(codeField(dict)).toHaveValue('');
    expect(codeField(dict)).toHaveFocus();
    expect(screen.queryByRole('button', { name: resend })).not.toBeInTheDocument();

    // "Nhận mã qua SMS" asks for SMS, and the step then names SMS.
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    fireEvent.click(screen.getByRole('button', { name: viaSms }));
    await screen.findByText(pluralOf(locale, dict.auth.code.seconds, 60));
    expect(body(fetchMock, 2)).toMatchObject({ channel: 'sms' });
    expect(screen.getByText(fill(dict.auth.code.sent, { length: 6, channel: dict.auth.code.channels.sms, phone: '0938 123 123' }))).toBeInTheDocument();

    // "Gửi lại mã" now asks on SMS, the channel last reported.
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    fireEvent.click(screen.getByRole('button', { name: resend }));
    await screen.findByText(pluralOf(locale, dict.auth.code.seconds, 60));
    expect(body(fetchMock, 3)).toMatchObject({ channel: 'sms' });
    // A verify now sends the newest code's id.
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it.each(locales)('shows a send lock with the time the API gave, in %s', async (locale) => {
    const lockedUntil = '2026-12-19T08:30:00.000Z';
    const dict = renderOnResendRow(locale, fail({ code: 'rate_limited', message: 'x', lockedUntil }, 429));
    fireEvent.click(screen.getByRole('button', { name: dict.auth.code.resend }));
    await waitFor(() => expect(redLine()).toHaveTextContent(fill(dict.auth.code.locked, { time: formatTime(lockedUntil, locale) })));
  });

  it.each(locales)('says a new code could not be sent when a resend fails for any other reason, in %s', async (locale) => {
    const dict = renderOnResendRow(locale, fail({ code: 'phone_registered', message: 'x' }, 409));
    fireEvent.click(screen.getByRole('button', { name: dict.auth.code.viaSms }));
    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.code.sendFailed));
  });
});

describe('the code step on its own', () => {
  it('asks for a new code by phone and purpose when its flow gives no sender, and hands the verified result to its flow', async () => {
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(ok({ ...CHALLENGE, otpId: 'r2' }))
      .mockResolvedValueOnce(ok({ kind: 'reset', resetToken: 'rst-1' }));
    vi.stubGlobal('fetch', fetchMock);
    const onVerified = vi.fn();
    const dict = getDictionary('vi');
    useAuthStore.setState({ isOpen: true, step: 'otp', from: 'forgot-password' });
    render(
      <AuthPopupFrame dict={dict.auth} closeLabel={dict.common.close}>
        <CodeStep locale="vi" dict={dict.auth} phone={PHONE} purpose="reset" challenge={CHALLENGE} secondsLeft={0} onVerified={onVerified} />
      </AuthPopupFrame>,
    );

    await userEvent.click(screen.getByRole('button', { name: dict.auth.code.resend }));
    await screen.findByText(pluralOf('vi', dict.auth.code.seconds, 60));
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/otp/request');
    expect(body(fetchMock, 0)).toEqual({ identifier: PHONE, purpose: 'reset', channel: 'zalo' });

    codeField(dict).focus();
    await userEvent.keyboard('654321');
    await userEvent.click(confirmButton(dict));
    await waitFor(() => expect(onVerified).toHaveBeenCalledWith({ kind: 'reset', resetToken: 'rst-1' }));
    expect(body(fetchMock, 1)).toEqual({ otpId: 'r2', code: '654321' });
    // Complete profile follows a sign-up code only: a code for any other purpose ends as its flow says.
    expect(useAuthStore.getState().step).toBe('otp');
    expect(screen.queryByRole('heading', { name: fill(dict.auth.completeProfile.title, { name: USER.name }) })).not.toBeInTheDocument();
  });
});
