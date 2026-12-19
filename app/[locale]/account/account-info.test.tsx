import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { homePath } from '@/lib/i18n/config';
import { useSessionStore } from '@/features/session/session-store';
import { AccountInfo } from './account-info';

const push = vi.fn();
vi.mock('next/navigation', () => ({ usePathname: () => '/en/account/profile', useRouter: () => ({ push, refresh: vi.fn() }) }));

const user = {
  id: 'u-001', phone: '0912345678', email: 'mai@example.vn', name: 'Mai', createdAt: '2026-01-15T09:00:00.000Z',
  gender: 'female' as const, dob: '1995-03-07', defaultRx: { left: -1.5, right: 0 },
};
const dict = getDictionary('en').account;
const { genders } = getDictionary('en').auth.completeProfile;
const { signOut } = getDictionary('en').accountMenu;
const json = (body: unknown) => new Response(JSON.stringify(body), { status: 200, headers: { 'content-type': 'application/json' } });
const ui = (u: Parameters<typeof AccountInfo>[0]['user'] = user) => render(<AccountInfo user={u} locale="en" dict={dict} genders={genders} signOutDict={signOut} closeLabel="Close" />);

afterEach(() => { vi.unstubAllGlobals(); push.mockClear(); });

describe('AccountInfo', () => {
  it('shows saved values and Default Rx as sph', () => {
    ui();
    expect(screen.getByText('07/03/1995')).toBeInTheDocument();
    expect(screen.getByText('−1.50')).toBeInTheDocument();
    expect(screen.getByText('0')).toBeInTheDocument();
    expect(screen.getByText('mai@example.vn')).toBeInTheDocument();
  });

  it('shows dashes and no email row when unset', () => {
    ui({ id: 'u', phone: '0912345678', name: 'Mai', createdAt: user.createdAt });
    expect(screen.getAllByText('—')).toHaveLength(4);
    expect(screen.queryByText(dict.email)).toBeNull();
  });

  it('saves personal info through PATCH and returns to read-only', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true, data: { ...user, name: 'Mai Nguyễn' } }));
    vi.stubGlobal('fetch', fetchMock);
    ui();
    await userEvent.click(screen.getByRole('button', { name: `${dict.edit} ${dict.personalInfo}` }));
    const name = screen.getByLabelText(dict.name);
    await userEvent.clear(name);
    await userEvent.type(name, 'Mai Nguyễn');
    await userEvent.click(screen.getByRole('button', { name: dict.save }));
    expect(await screen.findByText('Mai Nguyễn')).toBeInTheDocument();
    const [path, init] = fetchMock.mock.calls[0];
    expect(path).toBe('/api/account');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toMatchObject({ name: 'Mai Nguyễn', gender: 'female', dob: '1995-03-07', defaultRx: { left: -1.5, right: 0 } });
  });

  it('steps the Default Rx through the Default Rx range, 0.25 apart down to -10.00, so a saved -7.25 is kept', async () => {
    ui({ ...user, defaultRx: { left: -7.25, right: -9.75 } });
    await userEvent.click(screen.getByRole('button', { name: `${dict.edit} ${dict.personalInfo}` }));
    const t = dict.defaultRx;
    const left = screen.getByRole('status', { name: t.leftEye });
    expect(left).toHaveTextContent('-7.25');
    await userEvent.click(screen.getByRole('button', { name: `${t.decrease} ${t.leftEye}` }));
    expect(left).toHaveTextContent('-7.50');
    await userEvent.click(screen.getByRole('button', { name: `${t.decrease} ${t.rightEye}` }));
    expect(screen.getByRole('status', { name: t.rightEye })).toHaveTextContent('-10.00');
    expect(screen.getByRole('button', { name: `${t.decrease} ${t.rightEye}` })).toBeDisabled();
  });

  it('cancel discards edits', async () => {
    vi.stubGlobal('fetch', vi.fn());
    ui();
    await userEvent.click(screen.getByRole('button', { name: `${dict.edit} ${dict.accountInfo}` }));
    await userEvent.type(screen.getByLabelText(dict.email), 'x');
    await userEvent.click(screen.getByRole('button', { name: dict.cancel }));
    expect(screen.getByText('mai@example.vn')).toBeInTheDocument();
  });

  it('asks for the current password when the account has one', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true, data: user }));
    vi.stubGlobal('fetch', fetchMock);
    ui({ ...user, hasPassword: true });
    await userEvent.click(screen.getByRole('button', { name: dict.changePassword }));
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(dict.newPassword), 'brandnew1');
    await userEvent.click(within(dialog).getByRole('button', { name: dict.save }));
    expect(await within(dialog).findByText(dict.errors.currentPassword)).toBeInTheDocument();
    expect(fetchMock).not.toHaveBeenCalled();
    await userEvent.type(within(dialog).getByLabelText(dict.currentPassword), 'vivimoon123');
    await userEvent.click(within(dialog).getByRole('button', { name: dict.save }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ password: 'brandnew1', currentPassword: 'vivimoon123' });
  });

  it('sets a first password with no current-password field for a Google-only account', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true, data: { ...user, hasPassword: true } }));
    vi.stubGlobal('fetch', fetchMock);
    ui({ ...user, hasPassword: false });
    await userEvent.click(screen.getByRole('button', { name: dict.changePassword }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).queryByLabelText(dict.currentPassword)).toBeNull();
    await userEvent.type(within(dialog).getByLabelText(dict.newPassword), 'brandnew1');
    await userEvent.click(within(dialog).getByRole('button', { name: dict.save }));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ password: 'brandnew1' });
  });

  it('signs out through the one confirm: calls logout, clears the session, goes Home', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true, data: { ok: true } }));
    vi.stubGlobal('fetch', fetchMock);
    useSessionStore.getState().setUser(user);
    ui();
    await userEvent.click(screen.getByRole('button', { name: dict.signOut }));
    expect(fetchMock).not.toHaveBeenCalled();
    const confirm = screen.getByRole('dialog', { name: signOut.title });
    await userEvent.click(within(confirm).getByRole('button', { name: signOut.confirm }));
    await waitFor(() => expect(push).toHaveBeenCalledWith(homePath('en')));
    expect(fetchMock.mock.calls[0][0]).toBe('/api/auth/logout');
    expect(useSessionStore.getState().user).toBeNull();
  });

  it('only calls DELETE after confirmation', async () => {
    const fetchMock = vi.fn().mockResolvedValue(json({ ok: true, data: { ok: true } }));
    vi.stubGlobal('fetch', fetchMock);
    useSessionStore.getState().setUser(user);
    ui();
    await userEvent.click(screen.getByRole('button', { name: dict.deleteAccount }));
    expect(fetchMock).not.toHaveBeenCalled();
    const dialog = screen.getByRole('dialog');
    await userEvent.type(within(dialog).getByLabelText(dict.currentPassword), 'vivimoon123');
    await userEvent.click(within(dialog).getByRole('button', { name: dict.deleteAccount }));
    await waitFor(() => expect(push).toHaveBeenCalledWith('/en'));
    expect(fetchMock.mock.calls[0][1].method).toBe('DELETE');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ currentPassword: 'vivimoon123' });
    expect(useSessionStore.getState().user).toBeNull();
  });
});
