import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { cleanup, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { atWidth } from '@/tests/at-width';
import { enter } from '@/tests/enter';
import { pickPlace, stubFetch } from '@/tests/support/checkout-helpers';
import { lastToast, resetToasts } from '@/tests/toasts';

// The real address routes over the mock store, reached through a stubbed fetch.
const jar = new Map<string, string>();
vi.mock('next/headers', () => ({
  cookies: async () => ({ get: (n: string) => (jar.has(n) ? { name: n, value: jar.get(n) } : undefined), set: () => {}, delete: () => {} }),
}));
const refresh = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }));
process.env.AUTH_COOKIE_SECRET = 'test-secret';
const list = await import('@/app/api/account/addresses/route');
const one = await import('@/app/api/account/addresses/[id]/route');
const session = await import('@/app/api/auth/session/route');
const { signSession } = await import('@/lib/auth/cookie');
const { mockAccount, resetMockAddressesState } = await import('@/lib/api/resources/account/mock');
const { ADDRESS_LIMIT } = await import('@/lib/api/schemas/account');
const { AddressesView } = await import('./addresses-view');

// English, as the Address Book's tests are: the shared place pickers are found by their English labels.
const dict = getDictionary('en');
const t = dict.addresses;
const book = dict.addressBook;
const WHO = 'u-001';
const MAI_DEFAULT = '12 Lê Lợi, Bến Nghé, Hồ Chí Minh';
const MAI_OTHER = '88 Nguyễn Huệ, Bến Thành, Hồ Chí Minh';

function routes(path: string, init?: RequestInit) {
  if (path === '/api/auth/session') return session.GET();
  const request = new Request(`http://x${path}`, { ...init, headers: { 'content-type': 'application/json' } });
  const id = path.split('/')[4];
  const h = id ? one : list;
  const handler = (h as Record<string, (r: Request, c: { params: Promise<{ id: string }> }) => Promise<Response>>)[init?.method ?? 'GET'];
  return handler(request, { params: Promise.resolve({ id }) });
}

/** What the server page hands the view: the member's read. */
async function open(userId = WHO, d = dict) {
  render(<AddressesView memberId={userId} list={await mockAccount.listAddresses(userId)} dict={d} />);
}
const cards = () => within(screen.getByRole('list', { name: t.listLabel })).getAllByRole('listitem');
const fillUpTo = async (count: number) => {
  for (let i = (await mockAccount.listAddresses(WHO)).addresses.length; i < count; i++)
    await mockAccount.addAddress(WHO, { recipient: 'X', phone: '0900000000', line1: `${i} Pasteur`, ward: 'Bến Nghé', province: 'Hồ Chí Minh' });
};

beforeEach(() => {
  cleanup();
  jar.set('vivimoon_session', signSession(WHO));
  resetMockAddressesState();
  resetToasts();
  atWidth(true);
  stubFetch(routes);
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

/** Another member signs in, in a second tab: only the cookie says so. */
const signInElsewhere = () => { jar.set('vivimoon_session', signSession('u-002')); refresh.mockClear(); };

describe('the address page when another member has signed in in a second tab', () => {
  const both = async () => [(await mockAccount.listAddresses(WHO)).addresses, (await mockAccount.listAddresses('u-002')).addresses];

  it.each<[string, () => Promise<void>]>([
    ['a new Address', async () => {
      await userEvent.click(screen.getByRole('button', { name: t.add }));
      await enter(screen.getByLabelText(dict.checkout.recipient), 'Linh');
      await enter(screen.getByLabelText(dict.checkout.phone), '0987654321');
      await pickPlace('Hồ Chí Minh', 'Bến Nghé');
      await enter(screen.getByLabelText(dict.checkout.line1), '1 Le Loi');
      signInElsewhere();
      await userEvent.click(screen.getByRole('button', { name: t.addSubmit }));
    }],
    ['an edited one', async () => {
      await userEvent.click(within(cards()[1]).getByRole('button', { name: t.edit }));
      signInElsewhere();
      await userEvent.click(screen.getByRole('button', { name: book.saveEdit }));
    }],
    ['a deleted one', async () => {
      await userEvent.click(within(cards()[1]).getByRole('button', { name: t.edit }));
      await userEvent.click(screen.getByRole('button', { name: book.remove }));
      signInElsewhere();
      await userEvent.click(within(screen.getByRole('dialog', { name: t.deleteConfirm.title })).getByRole('button', { name: book.remove }));
    }],
    ['a new default', async () => {
      signInElsewhere();
      await userEvent.click(within(cards()[1]).getByRole('button', { name: t.setDefault }));
    }],
  ])('does not send %s, and asks for their page', async (_what, act) => {
    const writes: string[] = [];
    stubFetch((path, init) => { if (init?.method) writes.push(`${init.method} ${path}`); return routes(path, init); });
    const before = await both();
    await open();
    await act();
    await waitFor(() => expect(writes.length + refresh.mock.calls.length).toBeGreaterThan(0));
    expect(writes).toEqual([]);
    expect(refresh).toHaveBeenCalled();
    expect(await both()).toEqual(before);
    expect(lastToast()).toBeUndefined();
  });
});

describe('the address page', () => {
  it('draws the title, the add button and a card for every Address, the default first with its badge', async () => {
    await open();
    expect(screen.getByRole('heading', { level: 1, name: t.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.add })).toBeEnabled();
    const { addresses } = await mockAccount.listAddresses(WHO);
    expect(cards()).toHaveLength(addresses.length);
    for (const [i, a] of addresses.entries()) {
      const card = within(cards()[i]);
      expect(card.getByText(`${a.recipient}`)).toBeInTheDocument();
      expect(card.getByText(a.phone)).toBeInTheDocument();
      expect(card.getByText(`${a.line1}, ${a.ward}, ${a.province}`)).toBeInTheDocument();
      expect(card.getByRole('button', { name: t.edit })).toBeInTheDocument();
      expect(card.queryByText(t.defaultBadge) !== null, a.id).toBe(a.isDefault);
      expect(card.queryByRole('button', { name: t.setDefault }) === null, a.id).toBe(a.isDefault);
      expect(card.queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    }
    expect(within(cards()[0]).getByText(MAI_DEFAULT)).toBeInTheDocument();
  });

  it('writes the short badge and the longer add button on a phone', async () => {
    atWidth(false);
    await open();
    expect(screen.getByText(t.defaultBadgeShort)).toBeInTheDocument();
    expect(screen.queryByText(t.defaultBadge)).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: t.addMobile })).toBeInTheDocument();
  });

  it('"Đặt làm mặc định" sends only isDefault, moves that card first and toasts in green', async () => {
    const sent: unknown[] = [];
    stubFetch((path, init) => { if (init?.method === 'PATCH') sent.push(JSON.parse(String(init.body))); return routes(path, init); });
    await open();
    await userEvent.click(within(cards()[1]).getByRole('button', { name: t.setDefault }));
    await waitFor(() => expect(within(cards()[0]).getByText(MAI_OTHER)).toBeInTheDocument());
    expect(sent).toEqual([{ isDefault: true }]);
    expect(within(cards()[0]).getByText(t.defaultBadge)).toBeInTheDocument();
    expect(screen.getAllByText(t.defaultBadge)).toHaveLength(1);
    expect(lastToast()).toMatchObject({ message: t.toasts.defaultSet, tone: 'success' });
  });

  it('a refused "Đặt làm mặc định" toasts red and keeps the list', async () => {
    stubFetch((path, init) => (init?.method === 'PATCH' ? Response.json({ ok: false, error: { code: 'not_found', message: 'gone' } }, { status: 404 }) : routes(path, init)));
    await open();
    await userEvent.click(within(cards()[1]).getByRole('button', { name: t.setDefault }));
    await waitFor(() => expect(lastToast()).toMatchObject({ message: t.failed, tone: 'error' }));
    expect(within(cards()[0]).getByText(MAI_DEFAULT)).toBeInTheDocument();
  });

  it('adds an Address in a pop-up with the form view, then shows it with its green toast', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: t.add }));
    expect(screen.getByRole('heading', { name: t.addTitle })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: t.addSubmit }));
    expect(screen.getAllByText(dict.checkout.errors.required).length).toBeGreaterThan(0);
    // The form goes to the first field with an error, in the order they stand (note 1297:31595).
    expect(screen.getByLabelText(dict.checkout.recipient)).toHaveFocus();
    await enter(screen.getByLabelText(dict.checkout.recipient), 'Linh');
    await enter(screen.getByLabelText(dict.checkout.phone), '0987654321');
    await userEvent.click(screen.getByRole('button', { name: t.addSubmit }));
    expect(document.getElementById('book-province')).toHaveFocus();
    await pickPlace('Hồ Chí Minh', 'Bến Nghé');
    await enter(screen.getByLabelText(dict.checkout.line1), '5 Pasteur');
    await userEvent.click(screen.getByRole('button', { name: t.addSubmit }));
    expect(await screen.findByText('5 Pasteur, Bến Nghé, Hồ Chí Minh')).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: t.addTitle })).not.toBeInTheDocument();
    expect(cards()).toHaveLength(3);
    expect(lastToast()).toMatchObject({ message: t.toasts.added, tone: 'success' });
  });

  it('a refused save goes to "Thử lại" when the places could not be read, as both selects are off', async () => {
    vi.stubGlobal('fetch', async () => Response.json({ ok: false, error: { code: 'internal', message: 'down' } }, { status: 500 }));
    await open();
    await userEvent.click(screen.getByRole('button', { name: t.add }));
    await enter(screen.getByLabelText(dict.checkout.recipient), 'Linh');
    await enter(screen.getByLabelText(dict.checkout.phone), '0987654321');
    const retry = await screen.findByRole('button', { name: dict.checkout.locations.retry });
    await userEvent.click(screen.getByRole('button', { name: t.addSubmit }));
    expect(retry).toHaveFocus();
  });

  it('"Huỷ" closes the add pop-up without saving; the edit pop-up has none', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: t.add }));
    await userEvent.click(screen.getByRole('button', { name: t.cancel }));
    await waitFor(() => expect(screen.queryByRole('heading', { name: t.addTitle })).not.toBeInTheDocument());
    expect(cards()).toHaveLength(2);
    await userEvent.click(within(cards()[1]).getByRole('button', { name: t.edit }));
    expect(screen.queryByRole('button', { name: t.cancel })).not.toBeInTheDocument();
  });

  it('edits an Address where it is, with its toast; the default has no delete', async () => {
    await open();
    await userEvent.click(within(cards()[1]).getByRole('button', { name: t.edit }));
    expect(screen.getByRole('heading', { name: book.editTitle })).toBeInTheDocument();
    const street = screen.getByLabelText(dict.checkout.line1);
    await userEvent.clear(street);
    await enter(street, '99 Hai Bà Trưng');
    await userEvent.click(screen.getByRole('button', { name: book.saveEdit }));
    await waitFor(() => expect(within(cards()[1]).getByText('99 Hai Bà Trưng, Bến Thành, Hồ Chí Minh')).toBeInTheDocument());
    expect(lastToast()).toMatchObject({ message: t.toasts.saved, tone: 'success' });

    await userEvent.click(within(cards()[0]).getByRole('button', { name: t.edit }));
    expect(screen.queryByRole('button', { name: book.remove })).not.toBeInTheDocument();
  });

  it('asks before it deletes: "Bỏ qua" keeps what was typed, the confirm deletes with the neutral toast', async () => {
    await open();
    await userEvent.click(within(cards()[1]).getByRole('button', { name: t.edit }));
    await userEvent.type(screen.getByLabelText(dict.checkout.line1), ' B');
    await userEvent.click(screen.getByRole('button', { name: book.remove }));
    const confirm = await screen.findByRole('dialog', { name: t.deleteConfirm.title });
    expect(within(confirm).getByText(fill(t.deleteConfirm.body, { name: 'Nguyễn Thị Mai' }))).toBeInTheDocument();
    await userEvent.click(within(confirm).getByRole('button', { name: t.deleteConfirm.cancel }));
    expect(screen.getByLabelText(dict.checkout.line1)).toHaveValue('88 Nguyễn Huệ B');
    await userEvent.click(screen.getByRole('button', { name: book.remove }));
    await userEvent.click(within(await screen.findByRole('dialog', { name: t.deleteConfirm.title })).getByRole('button', { name: book.remove }));
    await waitFor(() => expect(cards()).toHaveLength(1));
    expect(screen.queryByText(MAI_OTHER)).not.toBeInTheDocument();
    expect(lastToast()).toMatchObject({ message: book.removed, tone: 'neutral' });
  });

  it('saves the email from the desktop edit pop-up, refuses a bad one and removes a cleared one', async () => {
    const emailOf = async () => (await mockAccount.listAddresses(WHO)).addresses[1].email;
    const save = async (value: string) => {
      await userEvent.click(within(cards()[1]).getByRole('button', { name: t.edit }));
      const field = screen.getByLabelText(dict.checkout.email);
      await userEvent.clear(field);
      if (value) await userEvent.type(field, value);
      await userEvent.click(screen.getByRole('button', { name: book.saveEdit }));
    };
    await open();
    await save('mai@');
    expect(screen.getByText(dict.checkout.errors.invalidEmail)).toBeInTheDocument();
    await userEvent.clear(screen.getByLabelText(dict.checkout.email));
    await userEvent.type(screen.getByLabelText(dict.checkout.email), 'mai@example.vn');
    await userEvent.click(screen.getByRole('button', { name: book.saveEdit }));
    await waitFor(async () => expect(await emailOf()).toBe('mai@example.vn'));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await save('');
    await waitFor(async () => expect(await emailOf()).toBeUndefined());
  });

  it('takes the red off a field as soon as it is changed, and leaves the others red', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: t.add }));
    await enter(screen.getByLabelText(dict.checkout.phone), '0912');
    await userEvent.click(screen.getByRole('button', { name: t.addSubmit }));
    expect(screen.getByLabelText(dict.checkout.phone)).toHaveAccessibleDescription(dict.checkout.errors.invalidPhone);
    await userEvent.type(screen.getByLabelText(dict.checkout.phone), '3');
    expect(screen.getByLabelText(dict.checkout.phone)).toBeValid();
    expect(screen.queryByText(dict.checkout.errors.invalidPhone)).toBeNull();
    expect(screen.getByLabelText(dict.checkout.recipient)).toBeInvalid();
  });

  it('draws the email on a phone too, and saves a change to it (designer answer 48)', async () => {
    await mockAccount.patchAddress(WHO, 'addr-seed-2', { email: 'keep@example.vn' });
    atWidth(false);
    await open();
    await userEvent.click(within(cards()[1]).getByRole('button', { name: t.edit }));
    const field = screen.getByLabelText(dict.checkout.email);
    expect(field).toHaveValue('keep@example.vn');
    await userEvent.clear(field);
    await userEvent.type(field, 'moi@example.vn');
    await userEvent.click(screen.getByRole('button', { name: book.saveEdit }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect((await mockAccount.listAddresses(WHO)).addresses[1].email).toBe('moi@example.vn');
  });

  it('does not close the pop-up on a press outside it', async () => {
    await open();
    await userEvent.click(screen.getByRole('button', { name: t.add }));
    await userEvent.click(document.body);
    expect(screen.getByRole('heading', { name: t.addTitle })).toBeInTheDocument();
  });

  it('at the limit the add button is off, and its tooltip opens on hover and on keyboard focus', async () => {
    await fillUpTo(ADDRESS_LIMIT);
    await open();
    const button = screen.getByRole('button', { name: t.add });
    expect(button).toBeDisabled();
    const words = fill(t.limitReached, { limit: ADDRESS_LIMIT });
    expect(screen.queryByText(words)).not.toBeInTheDocument();

    await userEvent.hover(button.parentElement!);
    expect(await screen.findByText(words)).toBeInTheDocument();
    await userEvent.unhover(button.parentElement!);
    await waitFor(() => expect(screen.queryByText(words)).not.toBeInTheDocument());

    await userEvent.tab();
    expect(button.parentElement).toHaveFocus();
    expect(await screen.findByText(words)).toBeInTheDocument();
  });

  it('below the limit the add button is on and has no tooltip', async () => {
    await fillUpTo(ADDRESS_LIMIT - 1);
    await open();
    const button = screen.getByRole('button', { name: t.add });
    expect(button).toBeEnabled();
    await userEvent.hover(button);
    expect(screen.queryByText(fill(t.limitReached, { limit: ADDRESS_LIMIT }))).not.toBeInTheDocument();
  });

  it.each([true, false])('an account with no Addresses shows its empty state (desktop %s) and keeps the add button in its place', async (desktop) => {
    atWidth(desktop);
    await open('u-fresh');
    expect(screen.getByRole('heading', { level: 2, name: t.empty.title })).toBeInTheDocument();
    expect(screen.getByText(desktop ? t.empty.desktopText : t.empty.mobileText)).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: t.listLabel })).not.toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(1);
    expect(screen.getByRole('button', { name: desktop ? t.add : t.addMobile })).toBeEnabled();
  });

  it.each(locales)('every string is in the %s dictionary', async (locale) => {
    const d = getDictionary(locale);
    await open(WHO, d);
    expect(screen.getByRole('heading', { level: 1, name: d.addresses.title })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: d.addresses.add })).toBeInTheDocument();
    expect(screen.getByText(d.addresses.defaultBadge)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: d.addresses.setDefault })).toBeInTheDocument();
  });
});
