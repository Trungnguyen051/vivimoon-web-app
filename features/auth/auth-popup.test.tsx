import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatPhone, formatTime } from '@/lib/utils/format';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { useToastStore } from '@/features/toast/toast-store';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import { AUTH_STEPS, CLOSING_FAILS, openAuth, useAuthStore } from './auth-store';
import { AuthPopup } from './auth-popup';

/**
 * The pop-up, rendered with the real dictionary and a mocked network, opened through the store's
 * `open()` and driven as a shopper would (spec #343, "Testing Decisions"). Moved here from the
 * old sign-in page's form test, which it replaces.
 */
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router }));

const USER = { id: 'u-003', name: 'Phạm Minh Anh', phone: '0901234567' };
const PHONE = '0901234567';

function ok(data: unknown) {
  return new Response(JSON.stringify({ ok: true, data }), { status: 200, headers: { 'content-type': 'application/json' } });
}
function fail(error: Record<string, unknown>, status: number) {
  return new Response(JSON.stringify({ ok: false, error }), { status, headers: { 'content-type': 'application/json' } });
}

/** jsdom's matchMedia matches nothing; this sets which side of the kit's `lg` the window is on. */
function atWidth(desktop: boolean) {
  vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => ({ matches: desktop, media: query }) as MediaQueryList);
}

function renderPopup(locale: Locale = 'vi') {
  const dict = getDictionary(locale);
  render(
    <>
      <AuthPopup locale={locale} dict={dict.auth} closeLabel={dict.common.close} />
      <ToastHost closeLabel={dict.common.close} />
    </>,
  );
  return dict;
}

function open(...args: Parameters<typeof openAuth>) {
  act(() => openAuth(...args));
  return screen.getByRole('dialog');
}

async function fillIn(dict: ReturnType<typeof getDictionary>, phone = PHONE, password = 'vivimoon123') {
  await userEvent.type(screen.getByLabelText(dict.auth.phone), phone);
  await userEvent.type(screen.getByLabelText(dict.auth.password), password);
}

const submit = (dict: ReturnType<typeof getDictionary>) => screen.getByRole('button', { name: dict.auth.submitSignIn });
const toast = () => useToastStore.getState();
/** The step's one red line: a live region in the pop-up from the start, empty until a refusal. */
const redLine = () => within(screen.getByRole('dialog')).getByRole('alert');

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  useAuthStore.setState({ isOpen: false, step: 'sign-in', phone: undefined, next: undefined });
  useSessionStore.setState({ user: null, status: 'anonymous' });
  useToastStore.setState({ toast: null, open: false });
  atWidth(true);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('the auth store', () => {
  it('names the seven steps of the spec', () => {
    expect(AUTH_STEPS).toEqual(['sign-in', 'sign-up', 'otp', 'complete-profile', 'welcome', 'forgot-password', 'new-password']);
  });

  it('opens on a step with a phone and a next, and closes', () => {
    openAuth('sign-up', { phone: PHONE, next: '/vi/orders' });
    expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'sign-up', phone: PHONE, next: '/vi/orders' });
    useAuthStore.getState().close();
    expect(useAuthStore.getState().isOpen).toBe(false);
  });
});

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

  it.each(locales)('links the legal line to the terms and privacy Policy pages in %s', (locale) => {
    const dict = renderPopup(locale);
    open('sign-in');
    for (const [name, page] of [[dict.auth.legal.terms, 'terms'], [dict.auth.legal.privacy, 'privacy']]) {
      const href = screen.getByRole('link', { name }).getAttribute('href')!;
      expect(href).toBe(`/${locale}/support/policies/${page}`);
      expect(resolveRoute(SEGMENT_ROOT, pathSegments(href, { stripLocale: true }))).not.toBeNull();
    }
  });
});

describe('signing in', () => {
  it.each(locales)('sets the session, closes, refreshes the page it stays on and shows the green toast in %s', async (locale) => {
    const fetchMock = vi.fn().mockResolvedValue(ok({ user: USER }));
    vi.stubGlobal('fetch', fetchMock);
    const dict = renderPopup(locale);
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ identifier: PHONE, password: 'vivimoon123' });
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/login');
    expect(useSessionStore.getState()).toMatchObject({ user: USER, status: 'authenticated' });
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
    expect(screen.getByText(dict.auth.signedIn).closest('[role="status"]')).not.toBeNull();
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

describe('closing', () => {
  it.each(locales)('closes by X with the red toast, stays on the page, and reopens empty, in %s', async (locale) => {
    const dict = renderPopup(locale);
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(screen.getByRole('alert')).toHaveTextContent(dict.auth.signInFailed);
    expect(router.push).not.toHaveBeenCalled();
    expect(router.refresh).not.toHaveBeenCalled();

    open('sign-in');
    expect(screen.getByLabelText(dict.auth.phone)).toHaveValue('');
    expect(screen.getByLabelText(dict.auth.password)).toHaveValue('');
  });

  it('closes by Esc on desktop, with the red toast', async () => {
    const dict = renderPopup();
    open('sign-in');
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast()).toMatchObject({ open: true, toast: { tone: 'error', message: dict.auth.signInFailed } });
  });

  it('stays open on Esc on mobile, where only X closes it', async () => {
    atWidth(false);
    const dict = renderPopup();
    open('sign-in');
    await userEvent.keyboard('{Escape}');
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(toast().open).toBe(false);
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([true, false])('never closes on the backdrop (desktop: %s)', async (desktop) => {
    atWidth(desktop);
    renderPopup();
    open('sign-in');
    await userEvent.click(document.querySelector('[data-slot="dialog-overlay"]')!);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(toast().open).toBe(false);
  });

  it('shows the red toast only at the steps where the account does not exist yet', () => {
    expect(Object.entries(CLOSING_FAILS).filter(([, fails]) => fails).map(([step]) => step)).toEqual(
      AUTH_STEPS.filter((step) => step !== 'complete-profile' && step !== 'welcome'),
    );
  });
});

describe('focus', () => {
  it('stays inside the pop-up and returns to what opened it', async () => {
    const dict = renderPopup();
    const opener = document.body.appendChild(document.createElement('button'));
    opener.addEventListener('click', () => openAuth('sign-in'));
    await userEvent.click(opener);
    const dialog = await screen.findByRole('dialog');

    // Past the last control and back round: Base UI's focus guards send focus back inside.
    for (let i = 0; i < 12; i++) {
      await userEvent.tab();
      await waitFor(() => expect(dialog).toContainElement(document.activeElement as HTMLElement));
    }
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(opener).toHaveFocus());
    opener.remove();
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
