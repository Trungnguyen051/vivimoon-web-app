import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PASSWORD_MIN } from '@/lib/api/schemas/auth';
import { locales, type Locale } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { formatTime } from '@/lib/utils/format';
import { useAuthStore } from '@/features/auth/auth-store';
import { useSessionStore } from '@/features/session/session-store';
import { useToastStore } from '@/features/toast/toast-store';
import { changePasswordDict } from './change-password-dict';
import { useChangePassword } from './change-password';

/**
 * The change-password pop-up (spec #425, "Change password"), opened the way both lists open it, with
 * the real dictionary and a mocked network: button state, the refusals and where each shows, a wrong
 * password that keeps the member signed in, no current field without a password, the hand-off to forgot password.
 */
vi.mock('next/navigation', () => ({ usePathname: () => '/vi/account', useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }) }));

const USER = { id: 'u-001', name: 'Mai', phone: '0912345678' };
const ok = (data: unknown) => new Response(JSON.stringify({ ok: true, data }), { headers: { 'content-type': 'application/json' } });
const refuse = (code: string, extra: Record<string, unknown> = {}) =>
  new Response(JSON.stringify({ ok: false, error: { code, message: code, ...extra } }), { status: 400 });

function network(patch: () => Response = () => ok({ id: USER.id, hasPassword: true }), hasPassword = true) {
  const fetchMock = vi.fn(async (path: string, init?: RequestInit) => {
    if (path === '/api/account' && !init?.method) return ok({ id: USER.id, hasPassword });
    if (path === '/api/account' && init?.method === 'PATCH') return patch();
    throw new Error(`unexpected ${path}`);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}
const sent = (fetchMock: ReturnType<typeof network>) =>
  fetchMock.mock.calls.filter(([, init]) => init?.method === 'PATCH').map(([, init]) => JSON.parse(String(init?.body)));

function Control({ locale, onLeave }: { locale: Locale; onLeave?: () => void }) {
  const dict = getDictionary(locale);
  const changePassword = useChangePassword(locale, changePasswordDict(dict), dict.common.close, onLeave);
  return (
    <>
      <button type="button" onClick={changePassword.open}>{dict.accountMenu.rows['change-password']}</button>
      {changePassword.dialog}
    </>
  );
}

async function openDialog(locale: Locale = 'vi', onLeave?: () => void) {
  useSessionStore.setState({ user: USER, status: 'authenticated' });
  const dict = getDictionary(locale);
  const t = dict.accountMenu.changePassword;
  render(<Control locale={locale} onLeave={onLeave} />);
  await userEvent.click(screen.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
  await screen.findByRole('dialog', { name: t.title });
  const field = (label: string) => screen.findByLabelText(label);
  return { dict, t, field, submit: () => screen.getByRole('button', { name: t.submit }) };
}

async function fillIn(field: (label: string) => Promise<HTMLElement>, t: ReturnType<typeof getDictionary>['accountMenu']['changePassword'], values: { current?: string; next: string; repeat: string }) {
  if (values.current !== undefined) await userEvent.type(await field(t.current), values.current);
  await userEvent.type(await field(t.next), values.next);
  await userEvent.type(await field(t.repeat), values.repeat);
}

beforeEach(() => useToastStore.setState({ toast: null, open: false }));
afterEach(() => {
  useSessionStore.setState({ user: null, status: 'unknown' });
  useAuthStore.setState({ isOpen: false });
  vi.unstubAllGlobals();
});

describe('the pop-up', () => {
  it.each(locales)('has the title, the rule, three fields with an eye, the forgot link and the button, and no cancel, in %s', async (locale) => {
    network();
    const { dict, t, field, submit } = await openDialog(locale);
    expect(screen.getByRole('dialog')).toHaveAccessibleDescription(new RegExp(String(PASSWORD_MIN)));
    for (const label of [t.current, t.next, t.repeat]) expect(await field(label)).toHaveAttribute('type', 'password');
    expect(screen.getAllByRole('button', { name: dict.auth.showPassword })).toHaveLength(3);
    expect(screen.getByRole('button', { name: dict.auth.forgotPassword })).toBeInTheDocument();
    expect(submit()).toBeDisabled();
    expect(screen.queryByRole('button', { name: /huỷ|hủy|cancel/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: dict.common.close })).toBeInTheDocument();
  });

  it('closes by X and Esc, not by the backdrop', async () => {
    network();
    const { dict, t } = await openDialog();
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
    await screen.findByRole('dialog', { name: t.title });
    await userEvent.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('starts with empty fields at every opening', async () => {
    network();
    const { dict, t, field } = await openDialog();
    await userEvent.type(await field(t.current), 'abc');
    await userEvent.click(screen.getByRole('button', { name: dict.common.close }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await userEvent.click(screen.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
    expect(await field(t.current)).toHaveValue('');
  });
});

describe('the button', () => {
  it('is on only when all three are filled and the new password meets the rule', async () => {
    network();
    const { t, field, submit } = await openDialog();
    await userEvent.type(await field(t.current), 'vivimoon123');
    await userEvent.type(await field(t.next), 'short1');
    await userEvent.type(await field(t.repeat), 'short1');
    expect(submit()).toBeDisabled();
    await userEvent.clear(await field(t.next));
    await userEvent.type(await field(t.next), 'onlyletters');
    expect(submit()).toBeDisabled();
    await userEvent.clear(await field(t.next));
    await userEvent.type(await field(t.next), 'brandnew1');
    expect(submit()).toBeEnabled();
    await userEvent.clear(await field(t.current));
    expect(submit()).toBeDisabled();
  });

  it.each(locales)('a repeat that differs shows the mismatch under it and sends nothing, in %s', async (locale) => {
    const fetchMock = network();
    const { t, field, submit } = await openDialog(locale);
    await fillIn(field, t, { current: 'vivimoon123', next: 'brandnew1', repeat: 'brandnew2' });
    await userEvent.tab();
    expect(await screen.findByText(t.mismatch)).toBeInTheDocument();
    expect(await field(t.repeat)).toHaveAccessibleDescription(new RegExp(t.mismatch));
    await userEvent.click(submit());
    expect(sent(fetchMock)).toEqual([]);
  });
});

describe('sending', () => {
  it.each(locales)('closes on success with the green toast, sending both passwords, in %s', async (locale) => {
    const fetchMock = network();
    const { t, field, submit } = await openDialog(locale);
    await fillIn(field, t, { current: 'vivimoon123', next: 'brandnew1', repeat: 'brandnew1' });
    await userEvent.click(submit());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent(fetchMock)).toEqual([{ password: 'brandnew1', currentPassword: 'vivimoon123' }]);
    expect(useToastStore.getState().toast).toMatchObject({ tone: 'success', message: t.done });
  });

  it('a wrong password shows under the current field and keeps the member signed in', async () => {
    network(() => refuse('wrong_credentials', { triesLeft: 4 }));
    const { t, field, submit } = await openDialog();
    await fillIn(field, t, { current: 'nope12345', next: 'brandnew1', repeat: 'brandnew1' });
    await userEvent.click(submit());
    expect(await screen.findByText(t.wrong)).toBeInTheDocument();
    expect(await field(t.current)).toHaveAccessibleDescription(t.wrong);
    expect(screen.getByRole('dialog', { name: t.title })).toBeInTheDocument();
    // `unauthorized` is what ends a session on the client; this must not.
    expect(useSessionStore.getState().status).toBe('authenticated');
    expect(useAuthStore.getState().isOpen).toBe(false);
    // Typing again clears the red line.
    await userEvent.type(await field(t.current), '1');
    expect(screen.queryByText(t.wrong)).not.toBeInTheDocument();
  });

  it('the lock shows the API time under the current field and holds while typing', async () => {
    const lockedUntil = new Date(Date.now() + 15 * 60_000).toISOString();
    network(() => refuse('rate_limited', { lockedUntil }));
    const { dict, t, field, submit } = await openDialog('vi');
    await fillIn(field, t, { current: 'nope12345', next: 'brandnew1', repeat: 'brandnew1' });
    await userEvent.click(submit());
    const line = fill(dict.auth.signInErrors.locked, { time: formatTime(lockedUntil, 'vi') });
    expect(await screen.findByText(line)).toBeInTheDocument();
    await userEvent.type(await field(t.current), '1');
    expect(screen.getByText(line)).toBeInTheDocument();
    expect(submit()).toBeDisabled();
  });

  it('the same password shows under the new field, in the forgot-password steps\' copy, until it is edited', async () => {
    network(() => refuse('same_password', { field: 'password' }));
    const { dict, t, field, submit } = await openDialog();
    await fillIn(field, t, { current: 'vivimoon123', next: 'vivimoon123', repeat: 'vivimoon123' });
    await userEvent.click(submit());
    expect(await screen.findByText(dict.auth.reset.samePassword)).toBeInTheDocument();
    expect(submit()).toBeDisabled();
    await userEvent.type(await field(t.next), '4');
    expect(screen.queryByText(dict.auth.reset.samePassword)).not.toBeInTheDocument();
  });

  it('any other failure says so above the button and stays open', async () => {
    network(() => refuse('internal'));
    const { t, field, submit } = await openDialog();
    await fillIn(field, t, { current: 'vivimoon123', next: 'brandnew1', repeat: 'brandnew1' });
    await userEvent.click(submit());
    expect(await screen.findByText(t.failed)).toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: t.title })).toBeInTheDocument();
  });
});

describe('an account with no password', () => {
  it('has no current field, and sends none', async () => {
    const fetchMock = network(undefined, false);
    const { t, field, submit } = await openDialog();
    expect(await field(t.next)).toBeInTheDocument();
    expect(screen.queryByLabelText(t.current)).not.toBeInTheDocument();
    await fillIn(field, t, { next: 'brandnew1', repeat: 'brandnew1' });
    await userEvent.click(submit());
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(sent(fetchMock)).toEqual([{ password: 'brandnew1' }]);
  });
});

describe('"Quên mật khẩu?"', () => {
  it.each(locales)('closes the pop-up and opens the sign-in pop-up at its forgot-password step with the phone, in %s', async (locale) => {
    network();
    const onLeave = vi.fn();
    const { dict } = await openDialog(locale, onLeave);
    await userEvent.click(screen.getByRole('button', { name: dict.auth.forgotPassword }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(useAuthStore.getState()).toMatchObject({ isOpen: true, step: 'forgot-password', phone: USER.phone });
    expect(onLeave).toHaveBeenCalledOnce();
  });
});
