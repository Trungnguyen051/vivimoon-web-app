import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/fill';
import { formatPhone, formatTime } from '@/lib/utils/format';
import { useSessionStore } from '@/features/session/session-store';
import { followLegalLine } from '@/tests/follow-legal-line';
import { PHONE, USER, enter, fail, ok, open, redLine, renderPopup, resetPopup, type Dict } from '@/tests/auth-popup';
import { useAuthStore } from './auth-store';

/**
 * The sign-in step in the pop-up (#348): its fields, signing in, refusals and the red line.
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


async function fillIn(dict: Dict, phone = PHONE, password = 'vivimoon123') {
  await enter(screen.getByLabelText(dict.auth.phone), phone);
  await enter(screen.getByLabelText(dict.auth.password), password);
}

const submit = (dict: Dict) => screen.getByRole('button', { name: dict.auth.submitSignIn });


describe('the sign-in step', () => {
  it('has the phone focused with the number keypad, the password with its eye, and no Google or Apple button', async () => {
    const dict = renderPopup();
    const dialog = open('sign-in');

    expect(within(dialog).getByRole('heading', { name: dict.auth.signInTitle })).toBeInTheDocument();
    const phone = screen.getByLabelText(dict.auth.phone);
    await waitFor(() => expect(phone).toHaveFocus());
    expect(phone).toHaveAttribute('inputmode', 'numeric');
    expect(screen.getByLabelText(dict.auth.password)).toHaveAttribute('type', 'password');
    expect(within(dialog).getByRole('button', { name: dict.auth.showPassword })).toBeInTheDocument();
    for (const name of [/google/i, /apple/i]) expect(within(dialog).queryByRole('button', { name })).not.toBeInTheDocument();
  });

  it('keeps "Đăng nhập" off until the phone has 10 digits and the password is not empty', async () => {
    const dict = renderPopup();
    open('sign-in');

    expect(submit(dict)).toBeDisabled();
    await userEvent.type(screen.getByLabelText(dict.auth.phone), PHONE.slice(0, -1));
    await userEvent.type(screen.getByLabelText(dict.auth.password), 'x');
    expect(submit(dict)).toBeDisabled();
    // Anything but digits is dropped, and an eleventh digit is not taken.
    await userEvent.type(screen.getByLabelText(dict.auth.phone), `-${PHONE.at(-1)}9`);
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(PHONE));
    expect(submit(dict)).toBeEnabled();
    await userEvent.clear(screen.getByLabelText(dict.auth.password));
    expect(submit(dict)).toBeDisabled();
  });

  it('writes the phone grouped as the frames do, sends its digits, and keeps the caret on its digit when editing inside it', async () => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ user: USER }));
    vi.stubGlobal('fetch', fetchMock);
    const dict = renderPopup();
    open('sign-in');
    const phone = screen.getByLabelText(dict.auth.phone);
    await userEvent.type(phone, PHONE);
    expect(phone).toHaveValue('0901 234 567');
    // Delete the 2 (after "0901 "): the caret stays just after the 1. Then type 9 there.
    await userEvent.type(phone, '{Backspace}', { initialSelectionStart: 6, initialSelectionEnd: 6 });
    expect(phone).toHaveValue('0901 345 67');
    await waitFor(() => expect((phone as HTMLInputElement).selectionStart).toBe(4));
    await userEvent.type(phone, '9', { initialSelectionStart: 4, initialSelectionEnd: 4, skipClick: true });
    expect(phone).toHaveValue('0901 934 567');
    await userEvent.type(screen.getByLabelText(dict.auth.password), 'x');
    await userEvent.click(submit(dict));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).identifier).toBe('0901934567');
  });

  it('shows the phone it was opened with', () => {
    const dict = renderPopup();
    open('sign-in', { phone: PHONE });
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(PHONE));
  });

  it.each(locales)('opens the terms and privacy Policy pages from the legal line in %s', async (locale) => {
    renderPopup(locale);
    open('sign-in');
    await followLegalLine(locale);
  });
});

describe('signing in', () => {
  it('that is refused is no sign-in to Google', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'wrong_credentials', message: 'x', triesLeft: 4 }, 401)));
    const dict = renderPopup();
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));
    await waitFor(() => expect(redLine()).not.toBeEmptyDOMElement());
    expect(track).not.toHaveBeenCalled();
  });

  it.each(locales)('sets the session, closes, refreshes the page it stays on and shows the green toast in %s', async (locale) => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ user: USER }));
    vi.stubGlobal('fetch', fetchMock);
    const dict = renderPopup(locale);
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ identifier: PHONE, password: 'vivimoon123' });
    // Google is told how, not who.
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'login', params: { method: 'phone' } });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/login');
    expect(useSessionStore.getState()).toMatchObject({ user: USER, status: 'authenticated' });
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText(dict.auth.signedIn).closest('[aria-live="polite"]')).not.toBeNull();
  });

  it('goes to next instead of staying, when next is an address on this site', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ user: USER })));
    const dict = renderPopup();
    open('sign-in', { next: '/vi/orders?tab=all#top' });
    await fillIn(dict);
    await userEvent.click(submit(dict));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/vi/orders?tab=all#top'));
    expect(router.refresh).not.toHaveBeenCalled();
  });

  it.each(['//evil.example/vi/orders', 'https://evil.example/vi', 'javascript:alert(1)'])(
    'stays on the page for a next that leaves the site: %s',
    async (next) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ user: USER })));
      const dict = renderPopup();
      open('sign-in', { next });
      await fillIn(dict);
      await userEvent.click(submit(dict));
      await waitFor(() => expect(router.refresh).toHaveBeenCalledOnce());
      expect(router.push).not.toHaveBeenCalled();
    },
  );

  it('sends once on a double press', async () => {
    let answer!: (response: Response) => void;
    const fetchMock = vi.fn().mockReturnValue(new Promise<Response>((resolve) => { answer = resolve; }));
    vi.stubGlobal('fetch', fetchMock);
    const dict = renderPopup();
    open('sign-in');
    await fillIn(dict);
    const form = submit(dict).closest('form')!;
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });
    answer(ok({ user: USER }));
    await waitFor(() => expect(router.refresh).toHaveBeenCalled());
    expect(fetchMock).toHaveBeenCalledOnce();
  });
});

describe('a refused sign-in', () => {
  it.each(locales.flatMap((locale) => [1, 4].map((triesLeft) => [locale, triesLeft] as const)))(
    'turns both fields red with the tries left the API gave, in %s (%i left)',
    async (locale, triesLeft) => {
      vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'wrong_credentials', message: 'x', triesLeft }, 401)));
      const dict = renderPopup(locale);
      open('sign-in');
      await fillIn(dict);
      await userEvent.click(submit(dict));

      const forms = dict.auth.signInErrors.wrongDetails;
      const form = new Intl.PluralRules(locale === 'vi' ? 'vi-VN' : 'en-US').select(triesLeft) === 'one' ? forms.one : forms.other;
      const line = await screen.findByText(fill(form, { count: triesLeft }));
      for (const label of [dict.auth.phone, dict.auth.password]) {
        const field = screen.getByLabelText(label);
        expect(field).toHaveAttribute('aria-invalid', 'true');
        expect(field).toHaveAccessibleDescription(line.textContent!);
      }
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(useSessionStore.getState().status).toBe('anonymous');
    },
  );

  it.each([['phone', '0'], ['password', 'x']] as const)('clears the line and the red when the %s is edited', async (field, key) => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'wrong_credentials', message: 'x', triesLeft: 3 }, 401)));
    const dict = renderPopup();
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));
    await waitFor(() => expect(redLine()).not.toBeEmptyDOMElement());

    const input = screen.getByLabelText(dict.auth[field]);
    if (field === 'phone') await userEvent.type(input, '{Backspace}');
    else await userEvent.type(input, key);
    expect(redLine()).toBeEmptyDOMElement();
    expect(screen.getByLabelText(dict.auth.phone)).not.toHaveAttribute('aria-invalid');
    expect(screen.getByLabelText(dict.auth.password)).not.toHaveAttribute('aria-invalid');
  });

  it.each(locales)('shows a lock with the time the API gave and keeps the button off, in %s', async (locale) => {
    const lockedUntil = '2026-12-19T08:30:00.000Z';
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(fail({ code: 'rate_limited', message: 'x', lockedUntil }, 429)));
    const dict = renderPopup(locale);
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));

    await waitFor(() => expect(redLine()).toHaveTextContent(fill(dict.auth.signInErrors.locked, { time: formatTime(lockedUntil, locale) })));
    expect(submit(dict)).toBeDisabled();
    // A new password does not lift the lock; another phone does.
    await userEvent.type(screen.getByLabelText(dict.auth.password), 'x');
    expect(redLine()).not.toBeEmptyDOMElement();
    expect(submit(dict)).toBeDisabled();
    await userEvent.type(screen.getByLabelText(dict.auth.phone), '{Backspace}9');
    expect(redLine()).toBeEmptyDOMElement();
    expect(submit(dict)).toBeEnabled();
  });

  it.each(locales)('says it could not sign in when the answer is anything else, in %s', async (locale) => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('offline')));
    const dict = renderPopup(locale);
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));
    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.signInErrors.failed));
    expect(submit(dict)).toBeEnabled();
  });
});

describe('the red line', () => {
  it('is a live region in the pop-up before any refusal arrives, and describes no field until then', () => {
    const dict = renderPopup();
    open('sign-in');
    expect(redLine()).toBeEmptyDOMElement();
    expect(screen.getByLabelText(dict.auth.password)).not.toHaveAttribute('aria-describedby');
  });
});

describe('a member signing in on a later visit', () => {
  it('sees no complete profile and no welcome', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ user: USER })));
    const dict = renderPopup();
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useAuthStore.getState().step).toBe('sign-in');
    expect(screen.queryByText(fill(dict.auth.welcome.title, { name: USER.name }))).not.toBeInTheDocument();
    expect(screen.queryByText(fill(dict.auth.completeProfile.title, { name: USER.name }))).not.toBeInTheDocument();
  });
});
