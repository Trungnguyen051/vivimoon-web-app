import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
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
import { AuthPopup, AuthPopupFrame } from './auth-popup';
import { CodeStep } from './code-step';
import type { OtpChallenge } from '@/lib/api/schemas/auth';
import type { Voucher } from '@/lib/api/schemas/cart';
import { defaultRxPowers } from '@/lib/api/schemas/rx';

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
      <AuthPopup locale={locale} dict={dict.auth} shared={dict} closeLabel={dict.common.close} />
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

/*
 * Sign-up → code, through the pop-up (#349). Moved here from the old sign-up page's form test,
 * which keeps only its Google and Apple test until #354 deletes the page.
 */
const NAME = 'Nguyễn Minh Anh';
const NEW_PHONE = '0938123123';
const NEW_PASSWORD = 'matkhau1';
const CHALLENGE: OtpChallenge = { otpId: 'o1', expiresAt: '2026-12-19T08:30:00.000Z', channel: 'zalo' };
const NEW_USER = { id: 'u-9', name: NAME, phone: NEW_PHONE };

type Dict = ReturnType<typeof getDictionary>;
const signUpButton = (dict: Dict) => screen.getByRole('button', { name: dict.auth.signUp.submit });
const confirmButton = (dict: Dict) => screen.getByRole('button', { name: dict.auth.code.submit });
const box = (dict: Dict, n: number) => screen.getByLabelText(fill(dict.auth.otpDigit, { n }));
const body = (fetchMock: ReturnType<typeof vi.fn>, call: number) => JSON.parse(fetchMock.mock.calls[call][1].body);
const pluralOf = (locale: Locale, forms: { one: string; other: string }, count: number) =>
  fill(new Intl.PluralRules(locale === 'vi' ? 'vi-VN' : 'en-US').select(count) === 'one' ? forms.one : forms.other, { count });

async function fillSignUp(dict: Dict, { name = NAME, phone = NEW_PHONE, password = NEW_PASSWORD } = {}) {
  if (name) await userEvent.type(screen.getByLabelText(dict.auth.name), name);
  if (phone) await userEvent.type(screen.getByLabelText(dict.auth.phone), phone);
  if (password) await userEvent.type(screen.getByLabelText(dict.auth.password), password);
}

/** Opens sign-up, fills it, sends it, and waits for the code step. */
async function toCodeStep(dict: Dict, fetchMock: ReturnType<typeof vi.fn>) {
  vi.stubGlobal('fetch', fetchMock);
  open('sign-up');
  await fillSignUp(dict);
  await userEvent.click(signUpButton(dict));
  await screen.findByRole('heading', { name: dict.auth.code.title });
}

describe('the auth store moving between steps', () => {
  it('keeps next, remembers the step it left, and goes back there', () => {
    openAuth('sign-up', { next: '/vi/orders' });
    useAuthStore.getState().go('otp', { phone: NEW_PHONE });
    expect(useAuthStore.getState()).toMatchObject({ step: 'otp', from: 'sign-up', phone: NEW_PHONE, next: '/vi/orders' });
    useAuthStore.getState().back();
    expect(useAuthStore.getState()).toMatchObject({ step: 'sign-up', next: '/vi/orders' });
  });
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
    expect(screen.getByLabelText(dict.auth.password)).toHaveAccessibleDescription(fill(dict.auth.signUp.passwordRule, { count: 8 }));
    // Both widths' footers are in the page; CSS shows the one its width writes (checked in the stories).
    for (const text of [dict.auth.signUp.footer.desktop, dict.auth.signUp.footer.mobile]) expect(within(dialog).getByText(text)).toBeInTheDocument();
    for (const name of [/google/i, /apple/i]) expect(within(dialog).queryByRole('button', { name })).not.toBeInTheDocument();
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
      await userEvent.type(password, bad);
      expect(signUpButton(dict)).toBeDisabled();
    }
    await userEvent.clear(password);
    await userEvent.type(password, NEW_PASSWORD);
    await userEvent.type(phone, '{Backspace}');
    expect(signUpButton(dict)).toBeDisabled();
    await userEvent.type(phone, NEW_PHONE.at(-1)!);
    await userEvent.clear(name);
    await userEvent.type(name, '   ');
    expect(signUpButton(dict)).toBeDisabled();
    await userEvent.type(name, NAME);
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
      const boxes = within(screen.getByRole('group', { name: dict.auth.otpCode })).getAllByRole('textbox');
      expect(boxes).toHaveLength(6);
      await waitFor(() => expect(boxes[0]).toHaveFocus());
      for (const b of boxes) expect(b).toHaveAttribute('inputmode', 'numeric');
      expect(screen.getByText(pluralOf(locale, dict.auth.code.seconds, 60))).toBeInTheDocument();

      await userEvent.keyboard('12345');
      expect(confirmButton(dict)).toBeDisabled();
      await userEvent.keyboard('6');
      expect(boxes.map((b) => (b as HTMLInputElement).value).join('')).toBe('123456');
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
    // Nothing ends yet: no toast, no refresh, until the pop-up is left.
    expect(toast().open).toBe(false);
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
      expect(box(dict, 1)).toHaveAccessibleDescription(redLine().textContent!);
      expect(screen.getByRole('heading', { name: dict.auth.code.title })).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: dict.auth.code.resend })).not.toBeInTheDocument();
      expect(screen.getByText(dict.auth.code.resendAfter, { exact: false })).toBeInTheDocument();
      expect(useSessionStore.getState().status).toBe('anonymous');
      // Editing the code clears the line.
      await userEvent.type(box(dict, 6), '{Backspace}');
      expect(redLine()).toBeEmptyDOMElement();
    },
  );

  it('accepts a pasted code across the boxes, moves on after a digit and back on Backspace from an empty box', async () => {
    const dict = renderPopup();
    await toCodeStep(dict, vi.fn().mockResolvedValue(ok(CHALLENGE)));
    fireEvent.paste(box(dict, 1), { clipboardData: { getData: () => '65-43 21' } });
    expect([1, 2, 3, 4, 5, 6].map((n) => (box(dict, n) as HTMLInputElement).value).join('')).toBe('654321');

    fireEvent.change(box(dict, 1), { target: { value: '7' } });
    expect(box(dict, 2)).toHaveFocus();
    fireEvent.change(box(dict, 2), { target: { value: '' } });
    fireEvent.keyDown(box(dict, 2), { key: 'Backspace' });
    expect(box(dict, 1)).toHaveFocus();
  });
});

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
    fireEvent.change(box(dict, 1), { target: { value: '9' } });

    // "Gửi lại mã" registers again with the same fields, on the channel the API reported.
    fireEvent.click(screen.getByRole('button', { name: resend }));
    await screen.findByText(pluralOf(locale, dict.auth.code.seconds, 60));
    expect(fetchMock.mock.calls[1][0]).toBe('/api/auth/register');
    expect(body(fetchMock, 1)).toEqual({ name: NAME, phone: NEW_PHONE, password: NEW_PASSWORD, channel: 'zalo' });
    expect(box(dict, 1)).toHaveValue('');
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
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const lockedUntil = '2026-12-19T08:30:00.000Z';
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(fail({ code: 'rate_limited', message: 'x', lockedUntil }, 429));
    const dict = renderPopup(locale);
    await toCodeStep(dict, fetchMock);
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    fireEvent.click(screen.getByRole('button', { name: dict.auth.code.resend }));
    await waitFor(() => expect(redLine()).toHaveTextContent(fill(dict.auth.code.locked, { time: formatTime(lockedUntil, locale) })));
  });

  it.each(locales)('says a new code could not be sent when a resend fails for any other reason, in %s', async (locale) => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const fetchMock = vi.fn().mockResolvedValueOnce(ok(CHALLENGE)).mockResolvedValueOnce(fail({ code: 'phone_registered', message: 'x' }, 409));
    const dict = renderPopup(locale);
    await toCodeStep(dict, fetchMock);
    await act(async () => { await vi.advanceTimersByTimeAsync(60_000); });
    fireEvent.click(screen.getByRole('button', { name: dict.auth.code.viaSms }));
    await waitFor(() => expect(redLine()).toHaveTextContent(dict.auth.code.sendFailed));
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
    expect(toast()).toMatchObject({ open: true, toast: { tone: 'error', message: dict.auth.signInFailed } });
    // The account is made only by a verified code (the auth mock's test); none was sent.
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/auth/otp/verify');
    expect(useSessionStore.getState().status).toBe('anonymous');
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

    box(dict, 1).focus();
    await userEvent.keyboard('654321');
    await userEvent.click(confirmButton(dict));
    await waitFor(() => expect(onVerified).toHaveBeenCalledWith({ kind: 'reset', resetToken: 'rst-1' }));
    expect(body(fetchMock, 1)).toEqual({ otpId: 'r2', code: '654321' });
    // Complete profile follows a sign-up code only: a code for any other purpose ends as its flow says.
    expect(useAuthStore.getState().step).toBe('otp');
    expect(screen.queryByRole('heading', { name: fill(dict.auth.completeProfile.title, { name: USER.name }) })).not.toBeInTheDocument();
  });
});

// Each case walks sign-up and its code first, so it gets more than the default 5 s on a busy machine.
describe('complete profile and welcome, after a sign-up code', { timeout: 15_000 }, () => {
  const DAY = 86_400_000;
  const WALLET: Voucher[] = [
    { code: 'VIVI10', title: 'Giảm 50K cho đơn đầu tiên', description: '', type: 'fixed', value: 50_000, minSpend: 300_000, expiresAt: new Date(Date.now() + 30 * DAY).toISOString(), status: 'active' },
    { code: 'FREESHIP', title: 'Miễn phí vận chuyển', description: '', type: 'shipping', value: 50_000, expiresAt: new Date(Date.now() + 30 * DAY).toISOString(), status: 'active' },
  ];
  const MEMBER = { tier: 'thuong', tiers: ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'], next: { tier: 'vilenser', remaining: 1_500_000 }, topTierBenefit: '' };
  const SAVED = { ...NEW_USER, gender: 'male' };

  /** The network the walk meets, by address: the register, the verify, the account update and the welcome step's two reads. */
  function network(user: Record<string, unknown> = NEW_USER, { saveFails = false } = {}) {
    return vi.fn(async (url: string, _init?: RequestInit) => {
      if (url === '/api/auth/register') return ok(CHALLENGE);
      if (url === '/api/auth/otp/verify') return ok({ kind: 'session', user });
      if (url === '/api/account') return saveFails ? fail({ code: 'server_error', message: 'Down' }, 500) : ok(SAVED);
      if (url === '/api/vouchers') return ok(WALLET);
      if (url === '/api/loyalty') return ok({ balance: 0, history: [], member: MEMBER });
      throw new Error(`unexpected ${url}`);
    });
  }
  const urls = (fetchMock: ReturnType<typeof vi.fn>) => fetchMock.mock.calls.map(([url]) => url);
  const accountCall = (fetchMock: ReturnType<typeof vi.fn>) => fetchMock.mock.calls.find(([url]) => url === '/api/account')![1] as RequestInit & { body: string };
  const profileTitle = (dict: Dict, name = NAME) => fill(dict.auth.completeProfile.title, { name });
  const welcomeTitle = (dict: Dict, name = NAME) => fill(dict.auth.welcome.title, { name });
  const done = (dict: Dict) => screen.getByRole('button', { name: dict.auth.completeProfile.submit });

  /** Walks sign-up and its code, and waits for complete profile. */
  async function toCompleteProfile(dict: Dict, fetchMock = network(), name = NAME) {
    await toCodeStep(dict, fetchMock);
    await userEvent.keyboard('123456');
    await userEvent.click(confirmButton(dict));
    await screen.findByRole('heading', { name: profileTitle(dict, name) });
    return fetchMock;
  }

  async function pick(eye: string, power: string) {
    await userEvent.click(screen.getByRole('combobox', { name: eye }));
    await userEvent.click(await screen.findByRole('option', { name: power }));
  }

  it.each(locales)('greets by the short name the API supplies, and by the full name otherwise, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toCompleteProfile(dict, network({ ...NEW_USER, shortName: 'Minh Anh' }), 'Minh Anh');
    cleanup();
    useAuthStore.setState({ isOpen: false });
    renderPopup(locale);
    await toCompleteProfile(dict, network(NEW_USER), NAME);
  });

  it.each(locales)('has the birthday as a date input, Nữ / Nam / Khác with Nữ picked, and two powers from 0.00 to 10.00 in 0.25 steps, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toCompleteProfile(dict);
    const t = dict.auth.completeProfile;

    expect(screen.getByLabelText(t.dob)).toHaveAttribute('type', 'date');
    await waitFor(() => expect(screen.getByLabelText(t.dob)).toHaveFocus());
    const genders = within(screen.getByRole('group', { name: t.gender })).getAllByRole('radio');
    expect(genders.map((r) => r.closest('label')!.textContent)).toEqual([t.genders.female, t.genders.male, t.genders.other]);
    expect(screen.getByRole('radio', { name: t.genders.female })).toBeChecked();

    const rx = screen.getByRole('group', { name: t.rx });
    for (const eye of [t.leftEye, t.rightEye]) expect(within(rx).getByRole('combobox', { name: eye })).toHaveTextContent('0.00');
    await userEvent.click(screen.getByRole('combobox', { name: t.leftEye }));
    const options = await screen.findAllByRole('option');
    expect(options.map((o) => o.textContent)).toEqual(defaultRxPowers().map((p) => p.toFixed(2)));
    expect(options.at(0)).toHaveTextContent('0.00');
    expect(options.at(-1)).toHaveTextContent('10.00');
  });

  it('keeps "Hoàn tất" off until a value changes, and off again when it is changed back', async () => {
    const dict = renderPopup();
    await toCompleteProfile(dict);
    const t = dict.auth.completeProfile;
    expect(done(dict)).toBeDisabled();
    await userEvent.click(screen.getByRole('radio', { name: t.genders.other }));
    expect(done(dict)).toBeEnabled();
    await userEvent.click(screen.getByRole('radio', { name: t.genders.female }));
    expect(done(dict)).toBeDisabled();
    await pick(t.rightEye, '0.25');
    expect(done(dict)).toBeEnabled();
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '1998-04-12' } });
    expect(done(dict)).toBeEnabled();
  });

  it.each(locales)('saves through the account update and goes on to welcome, in %s', async (locale) => {
    const dict = renderPopup(locale);
    const fetchMock = await toCompleteProfile(dict);
    const t = dict.auth.completeProfile;
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '1998-04-12' } });
    await userEvent.click(screen.getByRole('radio', { name: t.genders.male }));
    await pick(t.leftEye, '1.25');
    await pick(t.rightEye, '7.25');
    await userEvent.click(done(dict));

    await screen.findByRole('heading', { name: welcomeTitle(dict) });
    const patch = accountCall(fetchMock);
    expect(patch.method).toBe('PATCH');
    // The powers are myopia: saved below zero (GLOSSARY "Default Rx").
    expect(JSON.parse(patch.body)).toEqual({ gender: 'male', dob: '1998-04-12', defaultRx: { left: -1.25, right: -7.25 } });
    expect(useSessionStore.getState().user).toMatchObject(SAVED);
  });

  it('leaves the powers out of the save while both are still 0.00', async () => {
    const dict = renderPopup();
    const fetchMock = await toCompleteProfile(dict);
    await userEvent.click(screen.getByRole('radio', { name: dict.auth.completeProfile.genders.male }));
    await userEvent.click(done(dict));
    await screen.findByRole('heading', { name: welcomeTitle(dict) });
    expect(JSON.parse(accountCall(fetchMock).body)).toEqual({ gender: 'male' });
  });

  it.each(locales)('shows a visible failure when the save fails, stays, and clears it on an edit, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toCompleteProfile(dict, network(NEW_USER, { saveFails: true }));
    const t = dict.auth.completeProfile;
    await userEvent.click(screen.getByRole('radio', { name: t.genders.male }));
    await userEvent.click(done(dict));

    await waitFor(() => expect(redLine()).toHaveTextContent(t.failed));
    expect(done(dict)).toHaveAccessibleDescription(t.failed);
    expect(screen.getByRole('heading', { name: profileTitle(dict) })).toBeInTheDocument();
    expect(done(dict)).toBeEnabled();
    await userEvent.click(screen.getByRole('radio', { name: t.genders.other }));
    expect(redLine()).toBeEmptyDOMElement();
  });

  it('goes to welcome on "Bỏ qua" without saving', async () => {
    const dict = renderPopup();
    const fetchMock = await toCompleteProfile(dict);
    await userEvent.click(screen.getByRole('button', { name: dict.auth.completeProfile.skip }));
    await screen.findByRole('heading', { name: welcomeTitle(dict) });
    expect(urls(fetchMock)).not.toContain('/api/account');
  });

  it('saves once on a double press', async () => {
    const dict = renderPopup();
    const fetchMock = await toCompleteProfile(dict);
    await userEvent.click(screen.getByRole('radio', { name: dict.auth.completeProfile.genders.male }));
    const form = done(dict).closest('form')!;
    act(() => {
      form.requestSubmit();
      form.requestSubmit();
    });
    await screen.findByRole('heading', { name: welcomeTitle(dict) });
    expect(urls(fetchMock).filter((url) => url === '/api/account')).toHaveLength(1);
  });

  it.each([
    ['X', true],
    ['Esc', true],
    ['X', false],
  ] as const)('closes quietly by %s at complete profile (desktop: %s): no toast, no welcome, the page refreshed', async (way, desktop) => {
    atWidth(desktop);
    const dict = renderPopup();
    const fetchMock = await toCompleteProfile(dict);
    if (way === 'X') await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    else await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast().open).toBe(false);
    expect(useAuthStore.getState().step).toBe('complete-profile');
    expect(urls(fetchMock)).not.toContain('/api/vouchers');
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(useSessionStore.getState().status).toBe('authenticated');
  });

  it.each(locales)('lists the wallet\'s vouchers as tickets with no "Điều kiện", and the tier tag, in %s', async (locale) => {
    const dict = renderPopup(locale);
    const fetchMock = await toCompleteProfile(dict);
    await userEvent.click(screen.getByRole('button', { name: dict.auth.completeProfile.skip }));
    await screen.findByRole('heading', { name: welcomeTitle(dict) });

    const list = await screen.findByRole('list');
    expect(within(list).getAllByRole('listitem').map((li) => li.querySelector('p')!.textContent)).toEqual(WALLET.map((v) => v.title));
    expect(screen.queryByRole('button', { name: dict.voucherTicket.conditions })).not.toBeInTheDocument();
    expect(await screen.findByText(dict.tiers.thuong)).toBeInTheDocument();
    expect(screen.getByText(dict.auth.welcome.tier)).toBeInTheDocument();
    expect(urls(fetchMock)).toEqual(expect.arrayContaining(['/api/vouchers', '/api/loyalty']));
    // Focus moves into the step that has no field: its first control.
    expect(screen.getByRole('button', { name: dict.auth.welcome.shop })).toHaveFocus();
  });

  async function toWelcome(dict: Dict) {
    await toCompleteProfile(dict);
    await userEvent.click(screen.getByRole('button', { name: dict.auth.completeProfile.skip }));
    await screen.findByRole('heading', { name: welcomeTitle(dict) });
  }

  it.each([['"Mua sắm ngay"', 'shop'], ['X', 'close']] as const)('closes on %s and stays on the page, refreshed, with no toast', async (_, way) => {
    const dict = renderPopup();
    await toWelcome(dict);
    await userEvent.click(screen.getByRole('button', { name: way === 'shop' ? dict.auth.welcome.shop : dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(router.push).not.toHaveBeenCalled();
    expect(toast().open).toBe(false);
  });

  it('goes to next on "Mua sắm ngay", when the pop-up was opened with one', async () => {
    vi.stubGlobal('fetch', network());
    const dict = renderPopup();
    open('sign-up', { next: '/vi/checkout' });
    await fillSignUp(dict);
    await userEvent.click(signUpButton(dict));
    await screen.findByRole('heading', { name: dict.auth.code.title });
    await userEvent.keyboard('123456');
    await userEvent.click(confirmButton(dict));
    await userEvent.click(await screen.findByRole('button', { name: dict.auth.completeProfile.skip }));
    await userEvent.click(await screen.findByRole('button', { name: dict.auth.welcome.shop }));
    await waitFor(() => expect(router.push).toHaveBeenCalledWith('/vi/checkout'));
  });

  it.each(locales)('takes "Xem quyền lợi" to /loyalty and closes, with no toast, in %s', async (locale) => {
    const dict = renderPopup(locale);
    await toWelcome(dict);
    const link = screen.getByRole('link', { name: dict.auth.welcome.benefits });
    expect(link).toHaveAttribute('href', `/${locale}/loyalty`);
    expect(resolveRoute(SEGMENT_ROOT, pathSegments(`/${locale}/loyalty`, { stripLocale: true }))).not.toBeNull();
    await userEvent.click(link);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast().open).toBe(false);
  });

  it('shows no welcome to a member signing in on a later visit', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(ok({ user: USER })));
    const dict = renderPopup();
    open('sign-in');
    await fillIn(dict);
    await userEvent.click(submit(dict));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useAuthStore.getState().step).toBe('sign-in');
    expect(screen.queryByText(welcomeTitle(dict, USER.name))).not.toBeInTheDocument();
    expect(screen.queryByText(profileTitle(dict, USER.name))).not.toBeInTheDocument();
  });
});

/*
 * Forgot password → code → new password, through the pop-up (#351). Moved here from the old
 * forgot-password page's form test, which it replaces.
 */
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
    expect(toast().open).toBe(false);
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
    expect(newPassword(dict)).toHaveAccessibleDescription(fill(dict.auth.signUp.passwordRule, { count: 8 }));
    await waitFor(() => expect(newPassword(dict)).toHaveFocus());
    expect(within(dialog).getByRole('button', { name: dict.auth.forgot.backToSignIn })).toBeInTheDocument();

    expect(updateButton(dict)).toBeDisabled();
    // Letters only breaks the schema's rule, however well the two agree.
    await userEvent.type(newPassword(dict), 'matkhauu');
    await userEvent.type(confirmPassword(dict), 'matkhauu');
    expect(updateButton(dict)).toBeDisabled();
    await userEvent.clear(newPassword(dict));
    await userEvent.clear(confirmPassword(dict));
    await userEvent.type(newPassword(dict), NEW_SECRET);
    await userEvent.type(confirmPassword(dict), NEW_SECRET.slice(0, -1));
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
    expect(screen.getByText(dict.auth.reset.done).closest('[role="status"]')).not.toBeNull();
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
    expect(newPassword(dict)).toHaveAccessibleDescription(`${fill(dict.auth.signUp.passwordRule, { count: 8 })} ${dict.auth.reset.samePassword}`);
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
    expect(toast()).toMatchObject({ open: true, toast: { tone: 'error', message: dict.auth.signInFailed } });
    expect(fetchMock.mock.calls.map(([url]) => url)).not.toContain('/api/auth/password/reset');
    expect(useSessionStore.getState().status).toBe('anonymous');
  });
});
