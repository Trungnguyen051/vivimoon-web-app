import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { AddressesView } from '@/app/[locale]/account/addresses/addresses-view';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { mockAccount } from '@/lib/api/resources/account/mock';
import { ADDRESS_LIMIT, type AddressList } from '@/lib/api/schemas/account';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

const dict = getDictionary('vi');
const t = dict.addresses;
const book = dict.addressBook;

/** The house mock member `u-001` (`content/mock/users.ts`) holds two saved Addresses; `u-fresh` holds none. */
const WHO = 'u-001';
const NAME = 'Nguyễn Thị Mai';
type Args = { state: 'empty' | 'three' | 'limit' };

/** What the address mock holds once the story's own `beforeEach` has seeded it; the page's server read. */
let read: AddressList;

/** The Addresses the frames draw after the seeded two: the third card of `1297:30688`. */
const THIRD = { recipient: 'Trần Thu Hà', phone: '0912345678', line1: '45 Trần Phú', ward: 'Chợ Quán', province: 'Hồ Chí Minh' };

/**
 * The address page at 1440 and 375, around the account frame, from the house mocks in a loader. Desktop: empty `1297:30498`, list
 * `1297:30688`, add pop-up `1297:30926` and with errors `1297:30999`, edit `1297:31072`, after a delete `1297:31177`, after an edit
 * `1297:31367`; mobile: `1357:26991`, `1357:27037`, `1357:27166`, `1357:27243`, `1357:27320`, `1357:27424`, `1357:27518`. The limit with its
 * tooltip is not drawn in any frame (the rule note `1297:31589` writes it). The pop-ups are the checkout Address Book's form view (built in
 * #416), so their labels and buttons are that view's, not the account frames' variants. The pop-ups' requests (`POST`, `PATCH`,
 * `DELETE /api/account/addresses`) are answered by Mock Service Worker from the account mock (`.storybook/handlers.ts`). "Xoá địa chỉ"
 * opens the confirm pop-up (`1297:31145`, `1357:27392`) first.
 *
 * @summary The address page at 1440 and 375: empty, three Addresses, at the limit with the tooltip open, the add pop-up with errors, the edit pop-up of a non-default and of the default, the delete confirm, and after a delete or an edit with the toast.
 */
const meta = {
  title: 'Account/AddressesPage',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1 the badge's gold text, D2 white on the gold buttons, D3 the grey empty-state line and select placeholders); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/addresses' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  beforeEach: async ({ args }) => {
    // The signed-in member: the pop-ups' requests (the handlers' session) read the store.
    const who = args.state === 'empty' ? 'u-fresh' : WHO;
    useSessionStore.setState({ user: { id: who, name: NAME, phone: '0912345678' }, status: 'authenticated' });
    // The preview's `beforeEach` has just reset the address mock to its seed, so the extra Addresses go in here, not in a loader, and
    // the page reads what the mock then holds (a loader's would be reset away before the pop-ups' requests reach it).
    if (args.state !== 'empty') await mockAccount.addAddress(WHO, THIRD);
    if (args.state === 'limit') {
      for (let i = 3; i < ADDRESS_LIMIT; i++) await mockAccount.addAddress(WHO, { ...THIRD, recipient: `Người nhận ${i + 1}`, line1: `${i} Pasteur` });
    }
    read = await mockAccount.listAddresses(who);
  },
  loaders: [async () => ({ member: (await mockLoyalty.get(WHO)).member })],
  render: (_args, { loaded }) => (
    <>
      <AccountShell
        locale="vi"
        name={NAME}
        member={loaded.member}
        dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: dict.account.profileCard.toNextTier, navLabel: dict.account.title }}
      >
        <AddressesView memberId={useSessionStore.getState().user!.id} list={read} dict={dict} />
      </AccountShell>
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>
  ),
} satisfies Meta<Args>;

export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } } } as const;
const mobile = { globals: { viewport: { value: 'mobile' } } } as const;

const addLabel = (viewport?: string) => (viewport === 'mobile' ? t.addMobile : t.add);
type Canvas = Parameters<NonNullable<Story['play']>>[0]['canvas'];
/** The page's address list, not the sidebar's menu rows. */
const cards = (canvas: Canvas) => within(canvas.getByRole('list', { name: t.listLabel })).getAllByRole('listitem');
const cardOf = (canvas: Canvas, n: number) => within(cards(canvas)[n]);

/** The open pop-up named `name`, once its fade-in is over (a shot taken earlier shows it half drawn). */
async function popUp(name: string) {
  const dialog = await screen.findByRole('dialog', { name });
  await waitFor(() => expect(getComputedStyle(dialog).opacity).toBe('1'));
  return within(dialog);
}
const popUpGone = () => waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

/** Keeps the toast the story caused open for the shot: its 3 second timer would take it out. */
async function keepToast(message: string) {
  await waitFor(() => expect(screen.getByText(message)).toBeVisible());
  // A hovered toast pauses its timer, so it holds for the shot.
  await userEvent.hover(screen.getByText(message));
}

const empty: Story = {
  args: { state: 'empty' },
  play: async ({ canvas, globals }) => {
    await expect(canvas.getByRole('heading', { level: 2, name: t.empty.title })).toBeVisible();
    await expect(canvas.getByText(globals.viewport?.value === 'mobile' ? t.empty.mobileText : t.empty.desktopText)).toBeVisible();
    // No button of its own in the empty state: the add button is the one in its place.
    await expect(canvas.queryByRole('list', { name: t.listLabel })).not.toBeInTheDocument();
    await expect(canvas.getAllByRole('button', { name: /^Thêm địa chỉ/ })).toHaveLength(1);
    await expect(canvas.getByRole('button', { name: addLabel(globals.viewport?.value) })).toBeEnabled();
  },
};

const three: Story = {
  args: { state: 'three' },
  play: async ({ canvas }) => {
    await expect(cards(canvas)).toHaveLength(3);
    await expect(cardOf(canvas, 0).getByText(/^Địa chỉ mặc định$|^Mặc định$/)).toBeVisible();
    await expect(cardOf(canvas, 0).queryByRole('button', { name: t.setDefault })).not.toBeInTheDocument();
    await expect(cardOf(canvas, 1).getByRole('button', { name: t.setDefault })).toBeVisible();
  },
};

const limit: Story = {
  args: { state: 'limit' },
  play: async ({ canvas, userEvent: user, globals }) => {
    const button = canvas.getByRole('button', { name: addLabel(globals.viewport?.value) });
    await expect(button).toBeDisabled();
    // The button is off, so the tooltip's trigger is the focusable wrapper around it.
    await user.hover(button.parentElement!);
    const words = fill(t.limitReached, { limit: ADDRESS_LIMIT });
    // The tooltip opens after its hover delay and shows once placed: more than the default second on a slow runner.
    await waitFor(() => expect(screen.getByText(words)).toBeVisible(), { timeout: 5000 });
  },
};

const addErrors: Story = {
  args: { state: 'three' },
  play: async ({ canvas, userEvent: user, globals }) => {
    await user.click(canvas.getByRole('button', { name: addLabel(globals.viewport?.value) }));
    const dialog = await popUp(t.addTitle);
    await user.click(dialog.getByRole('button', { name: t.addSubmit }));
    await expect(dialog.getAllByText(dict.checkout.errors.required)).toHaveLength(5);
    await expect(dialog.getByLabelText(dict.checkout.recipient)).toHaveFocus();
    // The fields scroll and the buttons stay in sight (note 1357:27644).
    const submit = dialog.getByRole('button', { name: t.addSubmit }).getBoundingClientRect();
    await expect(submit.bottom).toBeLessThanOrEqual(window.innerHeight);
  },
};

/** Opens the edit pop-up of card `index`: a non-default Address has its box unticked and "Xoá địa chỉ"; the default's box is ticked and off with no delete. */
const edit = (index: number, isDefault: boolean): Story => ({
  args: { state: 'three' },
  play: async ({ canvas, userEvent: user }) => {
    await user.click(cardOf(canvas, index).getByRole('button', { name: t.edit }));
    const dialog = await popUp(book.editTitle);
    // On a phone as well: designer answer 48.
    await expect(dialog.getByLabelText(dict.checkout.email)).toBeVisible();
    const box = dialog.getByRole('checkbox', { name: book.setDefault });
    if (isDefault) {
      await expect(box).toBeChecked();
      await expect(box).toHaveAttribute('aria-disabled', 'true');
      await expect(dialog.queryByRole('button', { name: book.remove })).not.toBeInTheDocument();
    } else {
      await expect(box).not.toBeChecked();
      await expect(dialog.getByRole('button', { name: book.remove })).toBeVisible();
    }
  },
});

const editNonDefault = edit(1, false);
const editDefault = edit(0, true);

/** Opens the third card's edit pop-up, presses "Xoá địa chỉ" and answers the confirm pop-up. */
async function askToDelete(canvas: Canvas, user: Parameters<NonNullable<Story['play']>>[0]['userEvent']) {
  await user.click(cardOf(canvas, 2).getByRole('button', { name: t.edit }));
  const dialog = await popUp(book.editTitle);
  await user.click(dialog.getByRole('button', { name: book.remove }));
  return popUp(t.deleteConfirm.title);
}

const confirmDelete: Story = {
  args: { state: 'three' },
  play: async ({ canvas, userEvent: user }) => {
    const confirm = await askToDelete(canvas, user);
    await expect(confirm.getByRole('button', { name: t.deleteConfirm.cancel })).toBeVisible();
  },
};

const deleted: Story = {
  args: { state: 'three' },
  play: async ({ canvas, userEvent: user }) => {
    const confirm = await askToDelete(canvas, user);
    await user.click(confirm.getByRole('button', { name: book.remove }));
    await popUpGone();
    await waitFor(() => expect(cards(canvas)).toHaveLength(2));
    await keepToast(book.removed);
  },
};

const edited: Story = {
  args: { state: 'three' },
  play: async ({ canvas, userEvent: user }) => {
    await user.click(cardOf(canvas, 1).getByRole('button', { name: t.edit }));
    const dialog = await popUp(book.editTitle);
    await user.click(dialog.getByRole('button', { name: book.saveEdit }));
    await popUpGone();
    await keepToast(t.toasts.saved);
  },
};

const madeDefault: Story = {
  args: { state: 'three' },
  play: async ({ canvas, userEvent: user }) => {
    await user.click(cardOf(canvas, 2).getByRole('button', { name: t.setDefault }));
    await waitFor(() => expect(cardOf(canvas, 0).getByText('Trần Phú', { exact: false })).toBeVisible());
    await keepToast(t.toasts.defaultSet);
  },
};

/** @summary Use to check the empty address book at 1440: "Bạn chưa lưu địa chỉ nào" with its line and the add button at the title's right (1297:30498). */
export const EmptyDesktop: Story = { ...desktop, ...empty };
/** @summary Use to check the empty address book on a phone: the longer line and "Thêm địa chỉ mới" in the sticky bar (1357:26991). */
export const EmptyMobile: Story = { ...mobile, ...empty };
/** @summary Use to check three Addresses at 1440: the default first on a grey card with its badge, "Sửa" on each and "Đặt làm mặc định" on the others (1297:30688). */
export const ThreeAddressesDesktop: Story = { ...desktop, ...three };
/** @summary Use to check three Addresses on a phone: the short badge, the cards and "Thêm địa chỉ mới" in the sticky bar (1357:27037). */
export const ThreeAddressesMobile: Story = { ...mobile, ...three };
/** @summary Use to check an address book at its limit at 1440: the add button off and "Đã đạt tối đa 10 địa chỉ" above it. No frame draws this; the rule note 1297:31589 writes it. */
export const AtTheLimitDesktop: Story = { ...desktop, ...limit };
/** @summary Use to check an address book at its limit on a phone: the off button in the sticky bar and its tooltip above it. No frame draws this (note 1357:27643). */
export const AtTheLimitMobile: Story = { ...mobile, ...limit };
/** @summary Use to check the add pop-up with every field in error at 1440: "Vui lòng nhập thông tin" five times (1297:30999). The labels and buttons are the checkout Address Book's. */
export const AddWithErrorsDesktop: Story = { ...desktop, ...addErrors };
/** @summary Use to check the add pop-up with errors on a phone, 343px wide, the fields stacked (1357:27243). */
export const AddWithErrorsMobile: Story = { ...mobile, ...addErrors };
/** @summary Use to check the edit pop-up of a non-default Address at 1440: filled in, "Xoá địa chỉ" and "Lưu chỉnh sửa" (1297:31072). */
export const EditNonDefaultDesktop: Story = { ...desktop, ...editNonDefault };
/** @summary Use to check the edit pop-up of a non-default Address on a phone, with the email the frame does not draw yet (1357:27320, designer answer 48). */
export const EditNonDefaultMobile: Story = { ...mobile, ...editNonDefault };
/** @summary Use to check the edit pop-up of the default Address at 1440: its box ticked and off, and no "Xoá địa chỉ". No frame draws this; note 1297:31609 says the delete is hidden. */
export const EditDefaultDesktop: Story = { ...desktop, ...editDefault };
/** @summary Use to check the edit pop-up of the default Address on a phone. No frame draws this. */
export const EditDefaultMobile: Story = { ...mobile, ...editDefault };
/** @summary Use to check the delete confirm at 1440: "Xoá địa chỉ này?" over the list, "Bỏ qua" and the red "Xoá địa chỉ" (1297:31145). */
export const ConfirmDeleteDesktop: Story = { ...desktop, ...confirmDelete };
/** @summary Use to check the delete confirm on a phone (1357:27392). */
export const ConfirmDeleteMobile: Story = { ...mobile, ...confirmDelete };
/** @summary Use to check the list after a delete at 1440: two cards and the neutral toast "Đã xoá 1 địa chỉ trong danh sách" (1297:31177). */
export const DeletedDesktop: Story = { ...desktop, ...deleted };
/** @summary Use to check the list after a delete on a phone (1357:27424). */
export const DeletedMobile: Story = { ...mobile, ...deleted };
/** @summary Use to check the list after a saved edit at 1440: the card updated where it is and the green toast "Chỉnh sửa địa chỉ thành công" (1297:31367). */
export const EditedDesktop: Story = { ...desktop, ...edited };
/** @summary Use to check the list after a saved edit on a phone (1357:27518). */
export const EditedMobile: Story = { ...mobile, ...edited };
/** @summary Use to check "Đặt làm mặc định" at 1440: the card moved first with the badge and the green toast "Đã đặt làm địa chỉ mặc định". No frame draws the toast. */
export const MadeDefaultDesktop: Story = { ...desktop, ...madeDefault };
/** @summary Use to check "Đặt làm mặc định" on a phone. No frame draws the toast. */
export const MadeDefaultMobile: Story = { ...mobile, ...madeDefault };
