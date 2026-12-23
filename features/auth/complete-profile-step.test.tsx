import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/fill';
import { defaultRxPowers } from '@/lib/api/schemas/rx';
import { todayIso } from '@/lib/utils/format';
import { useSessionStore, type SessionUser } from '@/features/session/session-store';
import { atWidth } from '@/tests/at-width';
import { NAME, NEW_USER, fail, ok, open, redLine, renderPopup, resetPopup, toast, type Dict } from '@/tests/auth-popup';
import { useAuthStore } from './auth-store';

/**
 * Complete profile in the pop-up (#352). The walk to it (sign-up, then a verified code) is the
 * sign-up file's; these start from the store, as the code step leaves it: signed in, on
 * complete profile.
 */
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));
vi.mock('next/navigation', () => ({ useRouter: () => router, usePathname: () => '/vi' }));

const SAVED = { ...NEW_USER, gender: 'male' };

beforeEach(() => {
  router.push.mockReset();
  router.refresh.mockReset();
  resetPopup();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

/** The account update's answer, and what the welcome step it leads to reads. */
function network({ saveFails = false } = {}) {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
    if (url === '/api/account') return saveFails ? fail({ code: 'server_error', message: 'Down' }, 500) : ok(SAVED);
    if (url === '/api/vouchers') return ok({ vouchers: [], counts: { available: 0, used: 0, expired: 0 } });
    if (url === '/api/loyalty') return fail({ code: 'server_error', message: 'Down' }, 500);
    throw new Error(`unexpected ${url}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const urls = (fetchMock: ReturnType<typeof vi.fn>) => fetchMock.mock.calls.map(([url]) => url);
const accountCall = (fetchMock: ReturnType<typeof vi.fn>) => fetchMock.mock.calls.find(([url]) => url === '/api/account')![1] as RequestInit & { body: string };
const profileTitle = (dict: Dict, name = NAME) => fill(dict.auth.completeProfile.title, { name });
const welcomeTitle = (dict: Dict) => fill(dict.auth.welcome.title, { name: NAME });
const done = (dict: Dict) => screen.getByRole('button', { name: dict.auth.completeProfile.submit });

/** Signed in as `user` by a sign-up code, on complete profile. */
function toCompleteProfile(user: SessionUser = NEW_USER) {
  act(() => useSessionStore.getState().setUser(user));
  return open('complete-profile');
}

async function pick(eye: string, power: string) {
  await userEvent.click(screen.getByRole('combobox', { name: eye }));
  await userEvent.click(await screen.findByRole('option', { name: power }));
}

describe('complete profile', () => {
  it.each(locales)('greets by the short name the API supplies, and by the full name otherwise, in %s', (locale) => {
    const dict = renderPopup(locale);
    toCompleteProfile({ ...NEW_USER, shortName: 'Minh Anh' });
    expect(screen.getByRole('heading', { name: profileTitle(dict, 'Minh Anh') })).toBeInTheDocument();
    act(() => useAuthStore.getState().close());
    toCompleteProfile(NEW_USER);
    expect(screen.getByRole('heading', { name: profileTitle(dict) })).toBeInTheDocument();
  });

  it.each(locales)('has the birthday as a date input, Nữ / Nam / Khác with Nữ picked, and two powers from 0.00 to 10.00 in 0.25 steps, in %s', async (locale) => {
    const dict = renderPopup(locale);
    toCompleteProfile();
    const t = dict.auth.completeProfile;

    expect(screen.getByLabelText(t.dob)).toHaveAttribute('type', 'date');
    // A birthday after today is refused by the API, which would fail the whole step: the picker stops at today, as account info's does.
    expect(screen.getByLabelText(t.dob)).toHaveAttribute('max', todayIso());
    await waitFor(() => expect(screen.getByLabelText(t.dob)).toHaveFocus());
    const genders = within(screen.getByRole('radiogroup', { name: t.gender })).getAllByRole('radio');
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
    toCompleteProfile();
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
    const fetchMock = network();
    const dict = renderPopup(locale);
    toCompleteProfile();
    const t = dict.auth.completeProfile;
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '1998-04-12' } });
    await userEvent.click(screen.getByRole('radio', { name: t.genders.male }));
    // One eye is enough to show both are saved: the other goes as 0.00. (Each pick opens a 41-option list, the slow part.)
    await pick(t.rightEye, '7.25');
    await userEvent.click(done(dict));

    await screen.findByRole('heading', { name: welcomeTitle(dict) });
    const patch = accountCall(fetchMock);
    expect(patch.method).toBe('PATCH');
    // The powers are myopia: saved below zero (GLOSSARY "Default Rx").
    expect(JSON.parse(patch.body)).toEqual({ gender: 'male', dob: '1998-04-12', defaultRx: { left: 0, right: -7.25 } });
    expect(useSessionStore.getState().user).toMatchObject(SAVED);
  });

  it('leaves the powers out of the save while both are still 0.00', async () => {
    const fetchMock = network();
    const dict = renderPopup();
    toCompleteProfile();
    await userEvent.click(screen.getByRole('radio', { name: dict.auth.completeProfile.genders.male }));
    await userEvent.click(done(dict));
    await screen.findByRole('heading', { name: welcomeTitle(dict) });
    expect(JSON.parse(accountCall(fetchMock).body)).toEqual({ gender: 'male' });
  });

  it.each(locales)('shows a visible failure when the save fails, stays, and clears it on an edit, in %s', async (locale) => {
    network({ saveFails: true });
    const dict = renderPopup(locale);
    toCompleteProfile();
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
    const fetchMock = network();
    const dict = renderPopup();
    toCompleteProfile();
    await userEvent.click(screen.getByRole('button', { name: dict.auth.completeProfile.skip }));
    await screen.findByRole('heading', { name: welcomeTitle(dict) });
    expect(urls(fetchMock)).not.toContain('/api/account');
  });

  it('saves once on a double press', async () => {
    const fetchMock = network();
    const dict = renderPopup();
    toCompleteProfile();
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
  ] as const)('closes quietly by %s (desktop: %s): no toast, no welcome, the page refreshed', async (way, desktop) => {
    atWidth(desktop);
    const fetchMock = network();
    const dict = renderPopup();
    toCompleteProfile();
    if (way === 'X') await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    else await userEvent.keyboard('{Escape}');

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(toast()).toBeUndefined();
    expect(useAuthStore.getState().step).toBe('complete-profile');
    expect(urls(fetchMock)).not.toContain('/api/vouchers');
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(useSessionStore.getState().status).toBe('authenticated');
  });
});
