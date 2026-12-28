import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { atWidth } from '@/tests/at-width';
import { enter } from '@/tests/enter';
import { pickPlace, stubFetch } from '@/tests/support/checkout-helpers';
import { lastToast, resetToasts } from '@/tests/toasts';
import type { SavedAddress } from '@/lib/api/schemas/account';

// The real address routes over the mock store, reached through a stubbed fetch.
const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n) } : undefined), set: () => {}, delete: () => {} }),
}));
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }));
process.env.AUTH_COOKIE_SECRET = 'test-secret';
const list = await import('@/app/api/account/addresses/route');
const one = await import('@/app/api/account/addresses/[id]/route');
const session = await import('@/app/api/auth/session/route');
const { useSessionStore } = await import('@/features/session/session-store');
const { signSession } = await import('@/lib/auth/cookie');
const { resetMockAddressesState } = await import('@/lib/api/resources/account/mock');
const { AddressBook } = await import('./address-book');
const { mockAccount } = await import('@/lib/api/resources/account/mock');

const dict = getDictionary('en');
const t = dict.addressBook;

function routes(path: string, init?: RequestInit) {
  if (path === '/api/auth/session') return session.GET();
  const request = new Request(`http://x${path}`, { ...init, headers: { 'content-type': 'application/json' } });
  const id = path.split('/')[4];
  const h = id ? one : list;
  const handler = (h as Record<string, (r: Request, c: { params: Promise<{ id: string }> }) => Promise<Response>>)[init?.method ?? 'GET'];
  return handler(request, { params: Promise.resolve({ id }) });
}

const used = vi.fn<(a: SavedAddress) => void>();
function Harness() {
  const [open, setOpen] = useState(true);
  return <AddressBook open={open} onOpenChange={setOpen} onUse={used} dict={dict} />;
}
const card = async (name: string) => (await screen.findByText(name)).closest('li') as HTMLElement;

beforeEach(() => {
  jar.set('vivimoon_session', signSession('u-001'));
  useSessionStore.setState({ user: { id: 'u-001', name: 'Mai', phone: '0912345678' }, status: 'authenticated' });
  resetMockAddressesState();
  resetToasts();
  used.mockClear();
  atWidth(true);
  stubFetch(routes);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('AddressBook when another member has signed in in a second tab', () => {
  const MAIS = '12 Lê Lợi, Bến Nghé, Hồ Chí Minh';
  const THEIRS = '7 Pasteur, Bến Nghé, Hồ Chí Minh';
  beforeEach(async () => { await mockAccount.addAddress('u-002', { recipient: 'Bình', phone: '0987654321', line1: '7 Pasteur', ward: 'Bến Nghé', province: 'Hồ Chí Minh' }); });

  it('saves nothing of the last one’s form, and shows the Addresses of the one signed in now', async () => {
    render(<Harness />);
    await screen.findByText(MAIS);
    await userEvent.click(screen.getByRole('button', { name: t.add }));
    await enter(screen.getByLabelText(dict.checkout.recipient), 'Linh');
    await enter(screen.getByLabelText(dict.checkout.phone), '0912345678');
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await enter(screen.getByLabelText(dict.checkout.line1), '1 Le Loi');
    jar.set('vivimoon_session', signSession('u-002'));
    await userEvent.click(screen.getByRole('button', { name: t.saveNew }));
    expect(await screen.findByText(THEIRS)).toBeInTheDocument();
    expect(screen.queryByText('1 Le Loi', { exact: false })).toBeNull();
    expect((await mockAccount.listAddresses('u-002')).addresses.map((a) => a.recipient)).not.toContain('Linh');
    expect(lastToast()).toBeUndefined();
  });

  it('starts afresh when they sign in over it in this tab', async () => {
    render(<Harness />);
    await screen.findByText(MAIS);
    jar.set('vivimoon_session', signSession('u-002'));
    act(() => useSessionStore.getState().setUser({ id: 'u-002', name: 'Bình', phone: '0987654321' }));
    expect(await screen.findByText(THEIRS)).toBeInTheDocument();
    expect(screen.queryByText(MAIS)).toBeNull();
  });
});

describe('AddressBook', () => {
  it('lists the Addresses, marks the default and writes each as street, ward, province', async () => {
    render(<Harness />);
    expect(await screen.findByRole('heading', { name: t.title })).toBeInTheDocument();
    expect(await screen.findByText('12 Lê Lợi, Bến Nghé, Hồ Chí Minh')).toBeInTheDocument();
    expect(screen.getAllByText(t.defaultBadge)).toHaveLength(1);
    expect(within(await card('12 Lê Lợi, Bến Nghé, Hồ Chí Minh')).getByText(t.defaultBadge)).toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: t.use })).toHaveLength(2);
  });

  it('writes the short badge on a phone', async () => {
    atWidth(false);
    render(<Harness />);
    expect(await screen.findByText(t.defaultBadgeShort)).toBeInTheDocument();
  });

  it('"Use" hands the Address over, closes and says so in a toast', async () => {
    render(<Harness />);
    await userEvent.click(within(await card('88 Nguyễn Huệ, Bến Thành, Hồ Chí Minh')).getByRole('button', { name: t.use }));
    expect(used).toHaveBeenCalledWith(expect.objectContaining({ id: 'addr-seed-2' }));
    expect(screen.queryByRole('heading', { name: t.title })).not.toBeInTheDocument();
    expect(lastToast()?.message).toBe('Applied the address of Nguyễn Thị Mai');
    expect(lastToast()?.tone).toBe('success');
  });

  it('shows the empty state for an account with no Addresses, and adds one from it', async () => {
    jar.set('vivimoon_session', signSession('u-fresh'));
    render(<Harness />);
    expect(await screen.findByText(t.empty)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: t.addNow }));
    expect(screen.getByRole('heading', { name: t.add })).toBeInTheDocument();
  });

  it('turns "Add address" off at the limit', async () => {
    const { ADDRESS_LIMIT } = await import('@/lib/api/schemas/account');
    for (let i = 2; i < ADDRESS_LIMIT; i++) await mockAccount.addAddress('u-001', { recipient: 'X', phone: '0900000000', line1: `${i}`, ward: 'W', province: 'P' });
    render(<Harness />);
    expect(await screen.findByRole('button', { name: t.add })).toBeDisabled();
  });

  it('adds an Address with its toast, back on the list', async () => {
    render(<Harness />);
    await userEvent.click(await screen.findByRole('button', { name: t.add }));
    expect(screen.queryByRole('button', { name: t.remove })).not.toBeInTheDocument();
    await enter(screen.getByLabelText('Recipient name'), 'Linh');
    await enter(screen.getByLabelText('Recipient phone'), '0987654321');
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await enter(screen.getByLabelText('Street address'), '5 Pasteur');
    await userEvent.click(screen.getByRole('button', { name: t.saveNew }));
    expect(await screen.findByText('5 Pasteur, Bến Nghé, Hồ Chí Minh')).toBeInTheDocument();
    expect(lastToast()?.message).toBe(t.added);
  });

  it('says what is missing, refuses a phone checkout would refuse, and saves nothing', async () => {
    render(<Harness />);
    await userEvent.click(await screen.findByRole('button', { name: t.add }));
    await userEvent.click(screen.getByRole('button', { name: t.saveNew }));
    expect(screen.getAllByText(dict.checkout.errors.required).length).toBeGreaterThan(0);
    await enter(screen.getByLabelText('Recipient name'), 'Linh');
    await enter(screen.getByLabelText('Recipient phone'), 'abc');
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await enter(screen.getByLabelText('Street address'), '5 Pasteur');
    await userEvent.click(screen.getByRole('button', { name: t.saveNew }));
    expect(screen.getByText(dict.checkout.errors.invalidPhone)).toBeInTheDocument();
    expect((await mockAccount.listAddresses('u-001')).addresses).toHaveLength(2);
  });

  it('adds an Address as the default in one request', async () => {
    render(<Harness />);
    await userEvent.click(await screen.findByRole('button', { name: t.add }));
    await enter(screen.getByLabelText('Recipient name'), 'Linh');
    await enter(screen.getByLabelText('Recipient phone'), '0987654321');
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await enter(screen.getByLabelText('Street address'), '5 Pasteur');
    await userEvent.click(screen.getByRole('checkbox', { name: t.setDefault }));
    await userEvent.click(screen.getByRole('button', { name: t.saveNew }));
    const added = await screen.findByText('5 Pasteur, Bến Nghé, Hồ Chí Minh');
    expect(within(added.closest('li') as HTMLElement).getByText(t.defaultBadge)).toBeInTheDocument();
    expect(screen.getAllByText(t.defaultBadge)).toHaveLength(1);
  });

  it('shows the dictionary\'s words, not the route\'s, when a save is refused', async () => {
    const { ADDRESS_LIMIT } = await import('@/lib/api/schemas/account');
    render(<Harness />);
    await userEvent.click(await screen.findByRole('button', { name: t.add }));
    for (let i = 2; i < ADDRESS_LIMIT; i++) await mockAccount.addAddress('u-001', { recipient: 'X', phone: '0900000000', line1: `${i}`, ward: 'W', province: 'P' });
    await enter(screen.getByLabelText('Recipient name'), 'Linh');
    await enter(screen.getByLabelText('Recipient phone'), '0987654321');
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await enter(screen.getByLabelText('Street address'), '5 Pasteur');
    await userEvent.click(screen.getByRole('button', { name: t.saveNew }));
    expect(await screen.findByText(t.refused)).toBeInTheDocument();
    expect(screen.queryByText(/limit reached/i)).not.toBeInTheDocument();
  });

  it('edits an Address and sets it as the default', async () => {
    render(<Harness />);
    await userEvent.click(within(await card('88 Nguyễn Huệ, Bến Thành, Hồ Chí Minh')).getByRole('button', { name: t.edit }));
    expect(screen.getByRole('heading', { name: t.editTitle })).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText('Street address'));
    await enter(screen.getByLabelText('Street address'), '99 Hai Bà Trưng');
    await userEvent.click(screen.getByRole('checkbox', { name: t.setDefault }));
    await userEvent.click(screen.getByRole('button', { name: t.saveEdit }));
    const edited = await screen.findByText('99 Hai Bà Trưng, Bến Thành, Hồ Chí Minh');
    expect(within(edited.closest('li') as HTMLElement).getByText(t.defaultBadge)).toBeInTheDocument();
    expect(screen.getAllByText(t.defaultBadge)).toHaveLength(1);
    expect(lastToast()?.message).toBe(t.saved);
  });

  it('gives the default Address a ticked, disabled box and no delete', async () => {
    render(<Harness />);
    await userEvent.click(within(await card('12 Lê Lợi, Bến Nghé, Hồ Chí Minh')).getByRole('button', { name: t.edit }));
    const box = screen.getByRole('checkbox', { name: t.setDefault });
    expect(box).toBeChecked();
    expect(box).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(screen.getByText(t.setDefault));
    expect(box).toBeChecked();
    expect(screen.queryByRole('button', { name: t.remove })).not.toBeInTheDocument();
  });

  it('deletes at once, goes back to the list and says so', async () => {
    render(<Harness />);
    await userEvent.click(within(await card('88 Nguyễn Huệ, Bến Thành, Hồ Chí Minh')).getByRole('button', { name: t.edit }));
    await userEvent.click(screen.getByRole('button', { name: t.remove }));
    await waitFor(() => expect(screen.queryByText('88 Nguyễn Huệ, Bến Thành, Hồ Chí Minh')).not.toBeInTheDocument());
    expect(screen.getByText('12 Lê Lợi, Bến Nghé, Hồ Chí Minh')).toBeInTheDocument();
    expect(lastToast()?.message).toBe(t.removed);
    expect(lastToast()?.tone).toBe('neutral');
  });

  it.each([['desktop', true], ['phone', false]])('shows and saves an Address\'s email on %s', async (_, wide) => {
    atWidth(wide);
    await mockAccount.patchAddress('u-001', 'addr-seed-2', { email: 'mai@example.vn' });
    render(<Harness />);
    await userEvent.click(within(await card('88 Nguyễn Huệ, Bến Thành, Hồ Chí Minh')).getByRole('button', { name: t.edit }));
    const field = screen.getByLabelText(dict.checkout.email);
    expect(field).toHaveValue('mai@example.vn');
    await userEvent.clear(field);
    await userEvent.type(field, 'moi@example.vn');
    await userEvent.click(screen.getByRole('button', { name: t.saveEdit }));
    await waitFor(async () => expect((await mockAccount.listAddresses('u-001')).addresses[1].email).toBe('moi@example.vn'));
  });
});
