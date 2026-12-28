import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ACCOUNT_NAME_LENGTH } from '@/lib/api/schemas/account';
import { genderSchema, type User } from '@/lib/api/schemas/auth';
import { locales, type Locale } from '@/lib/i18n/config';
import { fill } from '@/lib/i18n/fill';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatDate, formatPhone, todayIso } from '@/lib/utils/format';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { resetToasts } from '@/tests/toasts';
import { AccountMenu } from '@/features/account-menu/account-menu';
import { AccountShell } from './account-shell';
import { AccountInfo } from './account-info';

const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn(), replace: vi.fn() }));
vi.mock('next/navigation', () => ({ usePathname: () => '/vi/account/profile', useRouter: () => router }));

const member: User = {
  id: 'u-001', phone: '0912345678', email: 'mai@example.vn', name: 'Mai', createdAt: '2026-01-15T09:00:00.000Z',
  gender: 'female', dob: '1995-03-07',
};
/** An account whose birthday was never saved: the form lets the member pick it. */
const noBirthday: User = { ...member, dob: undefined };
const lockedBirthday: User = { ...member, dobLocked: true };

/** The day after today, as a date input holds it. */
const tomorrow = () => new Date(Date.now() + 864e5).toLocaleDateString('en-CA');

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });
const saves = (data: Partial<User>) => vi.fn().mockResolvedValue(json({ ok: true, data: { ...member, ...data } }));

/** Stubs `fetch` with `inner`; who is signed in, which every save asks first, is this page's member and not `inner`'s to answer. */
const stubApi = (inner: (path: string, init?: RequestInit) => unknown) =>
  vi.stubGlobal('fetch', (path: string, init?: RequestInit) => (path === '/api/auth/session' ? Promise.resolve(json({ ok: true, data: { user: member } })) : inner(path, init)));

function ui(user: User, { locale = 'vi', edit }: { locale?: Locale; edit?: 'birthday' } = {}) {
  const dict = getDictionary(locale);
  // Strict mode, as `next dev` runs it: effects run twice on mount, and an effect that spends a one-shot ref (the birthday's focus) fails here.
  render(
    <StrictMode>
      <AccountInfo user={user} dict={dict.account} genders={dict.auth.completeProfile.genders} edit={edit} />
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </StrictMode>,
  );
  return dict.account;
}
const enterEdit = async (t: ReturnType<typeof getDictionary>['account']) => userEvent.click(screen.getByRole('button', { name: t.edit }));
const saveButton = (t: ReturnType<typeof getDictionary>['account']) => screen.getByRole('button', { name: t.save });

beforeEach(() => {
  router.replace.mockClear();
  useSessionStore.setState({ user: { id: member.id, name: member.name, phone: member.phone }, status: 'authenticated' });
});
afterEach(() => {
  vi.unstubAllGlobals();
  resetToasts();
});

describe('the view', () => {
  it.each(locales)('shows the five details and "Chỉnh sửa", and no heading of the card, in %s', (locale) => {
    const t = ui(member, { locale });
    const genders = getDictionary(locale).auth.completeProfile.genders;
    const rows = new Map([
      [t.name, member.name], [t.phone, formatPhone(member.phone)], [t.email, member.email!],
      [t.dob, formatDate(member.dob!)], [t.gender, genders[member.gender!]],
    ]);
    for (const [label, value] of rows) expect(screen.getByText(label).nextElementSibling).toHaveTextContent(value);
    expect(screen.getByRole('button', { name: t.edit })).toBeInTheDocument();
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.accountInfo);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('shows a dash for each value the account does not have', () => {
    const t = ui({ ...member, email: undefined, dob: undefined, gender: undefined });
    for (const label of [t.email, t.dob, t.gender]) expect(screen.getByText(label).nextElementSibling).toHaveTextContent('—');
  });

  it('draws no Default Rx, password, sign-out or delete control any more', () => {
    ui(member);
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});

describe('the form', () => {
  it('opens in the card with the name, the locked phone, the optional email, the birthday and three gender radios, and "Huỷ" beside a "Lưu chỉnh sửa" that is off', async () => {
    const t = ui(member);
    await enterEdit(t);
    expect(screen.getByLabelText(t.name)).toHaveValue(member.name);
    expect(screen.getByLabelText(t.phone)).toBeDisabled();
    expect(screen.getByLabelText(t.phone)).toHaveValue(formatPhone(member.phone));
    expect(screen.getByLabelText(t.emailOptional)).toHaveValue(member.email);
    expect(screen.getByLabelText(t.dob)).toHaveAttribute('type', 'date');
    const genders = getDictionary('vi').auth.completeProfile.genders;
    const group = screen.getByRole('radiogroup', { name: t.gender });
    expect(within(group).getAllByRole('radio').map((r) => r.closest('label')?.textContent)).toEqual(genderSchema.options.map((g) => genders[g]));
    expect(screen.getByRole('radio', { checked: true })).toHaveAccessibleName(genders[member.gender!]);
    expect(screen.getByRole('button', { name: t.cancel })).toBeEnabled();
    expect(saveButton(t)).toBeDisabled();
    expect(screen.getByLabelText(t.name)).toHaveFocus();
  });

  it('turns "Lưu chỉnh sửa" on for a change to any field, and off again when it is put back', async () => {
    const t = ui(noBirthday);
    await enterEdit(t);
    const changes: [() => unknown, () => unknown][] = [
      [() => userEvent.type(screen.getByLabelText(t.name), 'x'), () => userEvent.type(screen.getByLabelText(t.name), '{Backspace}')],
      [() => userEvent.type(screen.getByLabelText(t.emailOptional), 'x'), () => userEvent.type(screen.getByLabelText(t.emailOptional), '{Backspace}')],
      [() => fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '2000-01-02' } }), () => fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '' } })],
      [() => userEvent.click(screen.getByRole('radio', { name: getDictionary('vi').auth.completeProfile.genders.male })), () => userEvent.click(screen.getByRole('radio', { name: getDictionary('vi').auth.completeProfile.genders.female }))],
    ];
    for (const [change, revert] of changes) {
      expect(saveButton(t)).toBeDisabled();
      await change();
      expect(saveButton(t)).toBeEnabled();
      await revert();
      expect(saveButton(t)).toBeDisabled();
    }
  });

  it('titles the edit screen for a phone and keeps the page title for desktop, in one heading', async () => {
    const t = ui(member);
    await enterEdit(t);
    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.editTitle);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(t.accountInfo);
  });

  it('"Huỷ" drops the changes and returns to the view with the saved values, focus on "Chỉnh sửa"', async () => {
    const fetchMock = vi.fn();
    stubApi(fetchMock);
    const t = ui(member);
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(screen.getByRole('button', { name: t.cancel }));
    expect(screen.getByText(t.name).nextElementSibling).toHaveTextContent(member.name);
    expect(screen.getByRole('button', { name: t.edit })).toHaveFocus();
    await enterEdit(t);
    expect(screen.getByLabelText(t.name)).toHaveValue(member.name);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe('saving checks every field', () => {
  it.each([
    ['empty', '', 'nameRequired'],
    ['blank', '   ', 'nameRequired'],
    ['one character', 'A', 'nameLength'],
    ['over the limit', 'A'.repeat(ACCOUNT_NAME_LENGTH.max + 1), 'nameLength'],
  ] as const)('a name that is %s shows its error under the field, focuses it and sends nothing', async (_, name, key) => {
    const fetchMock = vi.fn();
    stubApi(fetchMock);
    for (const locale of locales) {
      const t = ui(member, { locale });
      await enterEdit(t);
      fireEvent.change(screen.getByLabelText(t.name), { target: { value: name } });
      await userEvent.click(saveButton(t));
      expect(screen.getByLabelText(t.name)).toHaveAccessibleDescription(key === 'nameLength' ? fill(t.errors.nameLength, ACCOUNT_NAME_LENGTH) : t.errors[key]);
      expect(screen.getByLabelText(t.name)).toBeInvalid();
      expect(screen.getByLabelText(t.name)).toHaveFocus();
      cleanup();
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Sign-up allows a one-character name, so a saved name can be out of the 2 to 50 range; it must not block saving another field.
  it('checks the name only when it was changed: a saved one-character name does not block saving the email', async () => {
    const fetchMock = saves({ name: 'M', email: 'new@example.vn' });
    stubApi(fetchMock);
    const t = ui({ ...member, name: 'M' });
    await enterEdit(t);
    fireEvent.change(screen.getByLabelText(t.emailOptional), { target: { value: 'new@example.vn' } });
    await userEvent.click(saveButton(t));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ email: 'new@example.vn' });
    expect(screen.queryByText(fill(t.errors.nameLength, ACCOUNT_NAME_LENGTH))).toBeNull();
  });

  it('accepts the shortest and the longest name', async () => {
    const fetchMock = saves({});
    stubApi(fetchMock);
    for (const name of ['Ai', 'A'.repeat(ACCOUNT_NAME_LENGTH.max)]) {
      const t = ui(member);
      await enterEdit(t);
      fireEvent.change(screen.getByLabelText(t.name), { target: { value: ` ${name} ` } });
      await userEvent.click(saveButton(t));
      await waitFor(() => expect(JSON.parse(fetchMock.mock.lastCall![1].body)).toEqual({ name }));
      cleanup();
    }
  });

  it.each(locales)('an email that is not an address shows "Email không đúng định dạng" under it and is focused, in %s', async (locale) => {
    const fetchMock = vi.fn();
    stubApi(fetchMock);
    const t = ui(member, { locale });
    await enterEdit(t);
    await userEvent.clear(screen.getByLabelText(t.emailOptional));
    await userEvent.type(screen.getByLabelText(t.emailOptional), 'minhanh@gmail');
    await userEvent.click(saveButton(t));
    expect(screen.getByLabelText(t.emailOptional)).toHaveAccessibleDescription(t.errors.email);
    expect(screen.getByLabelText(t.emailOptional)).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('focuses the first of two errors, and an error goes when its field is edited', async () => {
    const t = ui(member);
    await enterEdit(t);
    fireEvent.change(screen.getByLabelText(t.name), { target: { value: '' } });
    await userEvent.clear(screen.getByLabelText(t.emailOptional));
    await userEvent.type(screen.getByLabelText(t.emailOptional), 'x');
    await userEvent.click(saveButton(t));
    expect(screen.getByLabelText(t.name)).toHaveFocus();
    expect(screen.getByLabelText(t.name)).toBeInvalid();
    expect(screen.getByLabelText(t.emailOptional)).toBeInvalid();
    await userEvent.type(screen.getByLabelText(t.name), 'Mai');
    expect(screen.getByLabelText(t.name)).toBeValid();
    expect(screen.getByLabelText(t.emailOptional)).toBeInvalid();
  });

  it('lets an account with no email save without one', async () => {
    const fetchMock = saves({ name: 'Mai Nguyễn' });
    stubApi(fetchMock);
    const t = ui({ ...member, email: undefined });
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(saveButton(t));
    await waitFor(() => expect(screen.getByRole('button', { name: t.edit })).toBeInTheDocument());
  });
});

describe('the birthday', () => {
  it('takes the browser date input with today as the latest day, and says it can be saved once', async () => {
    const t = ui(noBirthday);
    await enterEdit(t);
    const dob = screen.getByLabelText(t.dob);
    expect(dob).toHaveAttribute('type', 'date');
    expect(dob).toHaveAttribute('max', todayIso());
    expect(dob).toBeEnabled();
    expect(dob).toHaveAccessibleDescription(t.birthdayOnce);
  });

  it.each(locales)('a hand-typed day after today shows its error under the birthday, focuses it and sends nothing, in %s', async (locale) => {
    const fetchMock = vi.fn();
    stubApi(fetchMock);
    const t = ui(noBirthday, { locale });
    await enterEdit(t);
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: tomorrow() } });
    await userEvent.click(saveButton(t));
    expect(screen.getByLabelText(t.dob)).toHaveAccessibleDescription(expect.stringContaining(t.errors.dobFuture));
    expect(screen.getByLabelText(t.dob)).toBeInvalid();
    expect(screen.getByLabelText(t.dob)).toHaveFocus();
    expect(fetchMock).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: todayIso() } });
    expect(screen.getByLabelText(t.dob)).toBeValid();
  });

  it('focuses the first of the errors when the birthday is the last of them (name, email, birthday)', async () => {
    const t = ui(noBirthday);
    await enterEdit(t);
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: tomorrow() } });
    fireEvent.change(screen.getByLabelText(t.name), { target: { value: '' } });
    await userEvent.click(saveButton(t));
    expect(screen.getByLabelText(t.name)).toHaveFocus();
    expect(screen.getByLabelText(t.dob)).toBeInvalid();
  });

  it('does not hold a saved day after today against a save that does not send it', async () => {
    const fetchMock = saves({ name: 'Mai Nguyễn' });
    stubApi(fetchMock);
    const t = ui({ ...noBirthday, dob: tomorrow() });
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(saveButton(t));
    await waitFor(() => expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: 'Mai Nguyễn' }));
  });

  it('saves today as the birthday', async () => {
    const fetchMock = saves({ dob: todayIso(), dobLocked: true });
    stubApi(fetchMock);
    const t = ui(noBirthday);
    await enterEdit(t);
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: todayIso() } });
    await userEvent.click(saveButton(t));
    await waitFor(() => expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ dob: todayIso() }));
  });

  it('shows the general save failure, not the API\'s English text, when the API refuses a future day, and keeps the form (if the browser check is ever bypassed)', async () => {
    const message = 'Birthday cannot be after today';
    stubApi(vi.fn().mockResolvedValue(json({ ok: false, error: { code: 'validation_failed', message } }, 400)));
    const t = ui(noBirthday);
    await enterEdit(t);
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '2000-01-02' } });
    await userEvent.click(saveButton(t));
    expect(await screen.findByText(t.saveFailed, { selector: '[data-slot="toast-title"]' })).toBeVisible();
    expect(screen.queryByText(message)).toBeNull();
    expect(screen.getByLabelText(t.dob)).toHaveValue('2000-01-02');
    expect(screen.getByRole('button', { name: t.save })).toBeEnabled();
  });

  it('is disabled with the line to contact support once the account says it is locked', async () => {
    const t = ui(lockedBirthday);
    await enterEdit(t);
    expect(screen.getByLabelText(t.dob)).toBeDisabled();
    expect(screen.getByLabelText(t.dob)).toHaveAccessibleDescription(t.birthdayLocked);
    expect(screen.queryByText(t.birthdayOnce)).toBeNull();
  });

  it('is not locked just because a birthday is on file: the lock is the account\'s to say', async () => {
    const t = ui(member); // has `dob`, no `dobLocked`
    await enterEdit(t);
    expect(screen.getByLabelText(t.dob)).toBeEnabled();
  });

  it('is never sent once locked, even when the form changes other fields', async () => {
    const fetchMock = saves({ name: 'Mai Nguyễn', dobLocked: true });
    stubApi(fetchMock);
    const t = ui(lockedBirthday);
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(saveButton(t));
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual({ name: 'Mai Nguyễn' });
  });

  it.each(locales)('words the API\'s refusal of a second change from the dictionary (the locked line) as a red toast and keeps the form, in %s', async (locale) => {
    const message = 'Your birthday can only be changed once. Contact support to change it.';
    stubApi(vi.fn().mockResolvedValue(json({ ok: false, error: { code: 'conflict', message, field: 'dob' } }, 409)));
    const t = ui(member, { locale });
    await enterEdit(t);
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '2000-01-02' } });
    await userEvent.click(saveButton(t));
    expect(await screen.findByText(t.birthdayLocked, { selector: '[role=alert] div' })).toBeInTheDocument(); // the toast's urgent copy, not the field's note
    expect(screen.queryByText(message)).toBeNull();
    expect(screen.getByLabelText(t.dob)).toHaveValue('2000-01-02');
    expect(useSessionStore.getState().user?.name).toBe(member.name);
  });
});

describe('?edit=birthday', () => {
  it('opens the form with the birthday focused', () => {
    const t = ui(noBirthday, { edit: 'birthday' });
    expect(screen.getByLabelText(t.dob)).toHaveFocus();
    expect(saveButton(t)).toBeDisabled();
  });

  it('focuses the name when the birthday is locked and cannot be focused', () => {
    const t = ui(lockedBirthday, { edit: 'birthday' });
    expect(screen.getByLabelText(t.name)).toHaveFocus();
  });

  it('drops "edit" from the address on "Huỷ", so pressing "Thêm ngay" again is a new address', async () => {
    const t = ui(noBirthday, { edit: 'birthday' });
    await userEvent.click(screen.getByRole('button', { name: t.cancel }));
    expect(router.replace).toHaveBeenCalledWith('/vi/account/profile');
  });

  it('drops "edit" from the address after a save, and leaves the address alone when it had none', async () => {
    stubApi(saves({ name: 'Mai Nguyễn' }));
    const t = ui(noBirthday, { edit: 'birthday' });
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(saveButton(t));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/vi/account/profile'));
    cleanup();
    router.replace.mockClear();
    const again = ui(noBirthday);
    await enterEdit(again);
    await userEvent.click(screen.getByRole('button', { name: again.cancel }));
    expect(router.replace).not.toHaveBeenCalled();
  });
});

describe('saving', () => {
  it.each(locales)('sends only what changed, toasts, returns to the view and replaces the session user, in %s', async (locale) => {
    const fetchMock = saves({ name: 'Mai Nguyễn', gender: 'male', dob: '2000-01-02', dobLocked: true, email: 'new@example.vn' });
    stubApi(fetchMock);
    const t = ui(noBirthday, { locale });
    const genders = getDictionary(locale).auth.completeProfile.genders;
    await enterEdit(t);
    await userEvent.clear(screen.getByLabelText(t.name));
    await userEvent.type(screen.getByLabelText(t.name), '  Mai Nguyễn ');
    await userEvent.clear(screen.getByLabelText(t.emailOptional));
    await userEvent.type(screen.getByLabelText(t.emailOptional), 'new@example.vn');
    fireEvent.change(screen.getByLabelText(t.dob), { target: { value: '2000-01-02' } });
    await userEvent.click(screen.getByRole('radio', { name: genders.male }));
    await userEvent.click(saveButton(t));

    const [path, init] = await waitFor(() => {
      expect(fetchMock).toHaveBeenCalledTimes(1);
      return fetchMock.mock.calls[0];
    });
    expect(path).toBe('/api/account');
    expect(init.method).toBe('PATCH');
    expect(JSON.parse(init.body)).toEqual({ name: 'Mai Nguyễn', email: 'new@example.vn', dob: '2000-01-02', gender: 'male' });

    expect(await screen.findByRole('button', { name: t.edit })).toBeInTheDocument();
    expect(screen.getByText(t.name).nextElementSibling).toHaveTextContent('Mai Nguyễn');
    expect(screen.getByText(t.gender).nextElementSibling).toHaveTextContent(genders.male);
    expect(screen.getByText(t.saved).closest('[aria-live=polite]')).not.toBeNull(); // the toasts' live region
    expect(useSessionStore.getState().user).toMatchObject({ name: 'Mai Nguyễn', dob: '2000-01-02' });
  });

  it('sends one request for a double press', async () => {
    const fetchMock = saves({ name: 'Mai Nguyễn' });
    stubApi(fetchMock);
    const t = ui(member);
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    const save = saveButton(t);
    fireEvent.click(save);
    fireEvent.click(save);
    await waitFor(() => expect(screen.getByRole('button', { name: t.edit })).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it.each(locales)('shows the general save failure from the dictionary, never the API\'s text, as a red toast and keeps the form and what was typed, in %s', async (locale) => {
    stubApi(vi.fn().mockResolvedValue(json({ ok: false, error: { code: 'conflict', message: 'That phone or email is already registered' } }, 409)));
    const t = ui(member, { locale });
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(saveButton(t));
    expect(await screen.findByText(t.saveFailed, { selector: '[role=alert] div' })).toBeInTheDocument(); // announced urgently
    expect(screen.queryByText('That phone or email is already registered')).toBeNull();
    expect(screen.getByLabelText(t.name)).toHaveValue('Mai Nguyễn');
    expect(saveButton(t)).toBeEnabled();
    expect(useSessionStore.getState().user?.name).toBe(member.name);
  });

  it.each(locales)('says under the email that another account has it, goes to it, and raises no toast (B15), in %s', async (locale) => {
    stubApi(vi.fn().mockResolvedValue(json({ ok: false, error: { code: 'conflict', message: 'x', field: 'email' } }, 409)));
    const t = ui(member, { locale });
    await enterEdit(t);
    const email = screen.getByLabelText(t.emailOptional);
    await userEvent.clear(email);
    await userEvent.type(email, 'linh@example.vn');
    await userEvent.click(saveButton(t));
    await waitFor(() => expect(email).toHaveAccessibleDescription(locale === 'vi' ? 'Email này đã được dùng cho tài khoản khác' : 'This email is already used by another account'));
    expect(email).toBeInvalid();
    expect(email).toHaveFocus();
    expect(screen.queryByText(t.saveFailed)).toBeNull();
    await userEvent.type(email, 'x');
    expect(email).toBeValid();
  });

  it('shows a red toast when the network fails', async () => {
    stubApi(vi.fn().mockRejectedValue(new Error('offline')));
    const t = ui(member);
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(saveButton(t));
    expect(await screen.findByText(t.saveFailed, { selector: '[data-slot="toast-title"]' })).toBeInTheDocument();
    expect(screen.queryByText(/Something went wrong/)).toBeNull();
    expect(screen.getByLabelText(t.name)).toBeInTheDocument();
  });
});

describe('leaving with unsaved changes', () => {
  const leave = () => {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
  };

  it('asks the browser\'s own confirm only while a change is not saved', async () => {
    stubApi(saves({ name: 'Mai Nguyễn' }));
    const t = ui(member);
    expect(leave()).toBe(false);
    await enterEdit(t);
    expect(leave()).toBe(false);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    expect(leave()).toBe(true);
    await userEvent.click(saveButton(t));
    await screen.findByRole('button', { name: t.edit });
    expect(leave()).toBe(false);
  });

  it('stops asking once "Huỷ" drops the changes', async () => {
    const t = ui(member);
    await enterEdit(t);
    await userEvent.type(screen.getByLabelText(t.name), ' Nguyễn');
    await userEvent.click(screen.getByRole('button', { name: t.cancel }));
    expect(leave()).toBe(false);
  });
});

describe('the new name', () => {
  it('shows in the sidebar and the Account Menu as soon as the save answers, with no reload', async () => {
    const renamed = { ...member, name: 'Mai Nguyễn' };
    stubApi(vi.fn(async (path: string) => {
      if (path === '/api/account') return json({ ok: true, data: renamed });
      if (path === '/api/loyalty') return json({ ok: true, data: { member: { tier: 'thuong', tiers: ['thuong', 'vilenser', 'vip-vilenser', 'svip-vilenser'], topTierBenefit: 'x' } } });
      return json({ ok: true, data: { vouchers: [], counts: { available: 0, used: 0, expired: 0 } } });
    }));
    const dict = getDictionary('vi');
    useSessionStore.setState({ user: member, status: 'authenticated' });
    render(
      <AccountShell locale="vi" name={member.name} dict={{ ...dict.accountMenu, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}>
        <AccountInfo user={member} dict={dict.account} genders={dict.auth.completeProfile.genders} />
      </AccountShell>,
    );
    const sidebarCard = () => screen.getByRole('navigation').previousElementSibling!;
    expect(sidebarCard()).toHaveTextContent(member.name);

    await userEvent.click(screen.getByRole('button', { name: dict.account.edit }));
    await userEvent.type(screen.getByLabelText(dict.account.name), ' Nguyễn');
    await userEvent.click(screen.getByRole('button', { name: dict.account.save }));
    await screen.findByRole('button', { name: dict.account.edit });
    expect(sidebarCard()).toHaveTextContent('Mai Nguyễn');
    // The header's menu, opened now, greets the new name: it reads the same store.
    render(<AccountMenu open onOpenChange={vi.fn()} locale="vi" dict={dict} />);
    expect(await screen.findByRole('dialog')).toHaveTextContent('Mai Nguyễn');
  });
});
