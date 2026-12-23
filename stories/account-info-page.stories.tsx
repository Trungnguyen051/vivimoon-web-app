import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, waitFor } from 'storybook/test';
import { AccountShell } from '@/app/[locale]/account/account-shell';
import { AccountInfo } from '@/app/[locale]/account/account-info';
import { mockAccount } from '@/lib/api/resources/account/mock';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { changePasswordDict } from '@/features/account-menu/change-password-dict';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { ToastHost } from '@/features/toast/toast-host';

const dict = getDictionary('vi');
const t = dict.account;

/** The house mock member `u-001` (`content/mock/users.ts`): its birthday is saved and so locked; the other story account has the birthday still open. */
const SAVED = await mockAccount.get('u-001');
const ACCOUNTS = {
  /** A birthday on file that can still be saved, as the frames draw it (helper "Lưu ý…"), and a gender picked. */
  open: { ...SAVED, gender: 'female' as const, dobLocked: undefined },
  locked: { ...SAVED, gender: 'female' as const },
};

/**
 * The account info page as the route renders it: the account frame around `AccountInfo`, which takes the account read as
 * props (the server page's `readAccount` cannot run in a story). "Lưu chỉnh sửa" goes through `PATCH /api/account`, answered by
 * Mock Service Worker from the identity mock (`.storybook/handlers.ts`), which locks a birthday once saved. Desktop `1293:27231`
 * (view), `1293:27490` (editing with an error), `1293:27728` (saved, toast); mobile `1352:25169`, `1352:25245`, `1352:25375`.
 *
 * @summary The account info page at 1440 and 375: the view, the form with an error, a locked birthday, and a save with its toast.
 */
const meta = {
  title: 'Account/AccountInfoPage',
  parameters: { layout: 'fullscreen', nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/profile' } } },
  /** `-m-6` undoes the preview's padding, so the frame has the screen's full width, its own padding only. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  loaders: [async () => ({ member: (await mockLoyalty.get(SAVED.id)).member })],
  beforeEach: async () => {
    // The mock member has no gender on file; the save's answer is the account, so the view after a save would show a dash.
    await mockAccount.update(SAVED.id, { gender: 'female' });
    // The signed-in member: the sidebar's name and the save's `PATCH` (the handler's session) read the store.
    useSessionStore.setState({ user: { id: SAVED.id, name: SAVED.name, phone: SAVED.phone, email: SAVED.email, dob: SAVED.dob }, status: 'authenticated' });
  },
  render: (args, { loaded }) => (
    <>
      <AccountShell
        locale="vi"
        name={SAVED.name}
        member={loaded.member}
        dict={{ rows: dict.accountMenu.rows, signOut: dict.accountMenu.signOut, close: dict.common.close, changePassword: changePasswordDict(dict), tiers: dict.tiers, toNextTier: t.profileCard.toNextTier, navLabel: t.title }}
      >
        <AccountInfo user={ACCOUNTS[args.account]} dict={t} genders={dict.auth.completeProfile.genders} />
      </AccountShell>
      <ToastHost label={dict.common.notifications} closeLabel={dict.common.close} />
    </>
  ),
  args: { account: 'open' },
} satisfies Meta<{ account: keyof typeof ACCOUNTS }>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Presses "Chỉnh sửa" and waits for the form. */
const openForm: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: t.edit }));
  await expect(canvas.getByLabelText(t.name)).toBeVisible();
};

/** Types a bad email and saves, which shows the frames' error under it. */
const saveBadEmail: NonNullable<Story['play']> = async (context) => {
  await openForm(context);
  const { canvas, userEvent } = context;
  await userEvent.clear(canvas.getByLabelText(t.emailOptional));
  await userEvent.type(canvas.getByLabelText(t.emailOptional), 'minhanh@gmail');
  await userEvent.click(canvas.getByRole('button', { name: t.save }));
  await expect(canvas.getByText(t.errors.email)).toBeVisible();
  await expect(canvas.getByLabelText(t.emailOptional)).toHaveFocus();
  // The frames draw no focus ring: let go of the field before the shot.
  canvas.getByLabelText(t.emailOptional).blur();
};

/** Types a day far after today (a fixed one, so the shot does not change with the date) into the open birthday and saves, which shows the error under it (no frame draws this one). */
const saveFutureBirthday: NonNullable<Story['play']> = async (context) => {
  await openForm(context);
  const { canvas, userEvent } = context;
  // A date input takes a day as one value, not as keys.
  fireEvent.change(canvas.getByLabelText(t.dob), { target: { value: '2099-12-31' } });
  await userEvent.click(canvas.getByRole('button', { name: t.save }));
  await expect(canvas.getByText(t.errors.dobFuture)).toBeVisible();
  await expect(canvas.getByLabelText(t.dob)).toHaveFocus();
  canvas.getByLabelText(t.dob).blur();
};

/** Changes the name, saves through MSW and waits for the view with the toast, held still for the shot. */
const saveName: NonNullable<Story['play']> = async (context) => {
  await openForm(context);
  const { canvas, userEvent } = context;
  await userEvent.type(canvas.getByLabelText(t.name), ' Anh');
  await userEvent.click(canvas.getByRole('button', { name: t.save }));
  await expect(await canvas.findByRole('button', { name: t.edit })).toBeVisible();
  // Focus came back to "Chỉnh sửa", as it should; the frames draw no focus ring, so let go of it before the shot.
  canvas.getByRole('button', { name: t.edit }).blur();
  await expect(canvas.getAllByText(`${SAVED.name} Anh`).length).toBeGreaterThan(0);
  // The toast fades in: wait until it is shown, not just present.
  await waitFor(() => expect(canvas.getByText(t.saved)).toBeVisible());
  // A hovered toast pauses its timer, so it holds for the shot.
  await userEvent.hover(canvas.getByText(t.saved));
};

/** @summary Use to check the read-only card on desktop: five values in a three-column grid and the gold "Chỉnh sửa" at the bottom right, no heading on the card. Frame 1293:27231. */
export const ViewDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: t.accountInfo })).toBeVisible();
    await expect(canvas.getByText(t.phone).nextElementSibling).toHaveTextContent('0912 345 678');
    await expect(canvas.getByRole('button', { name: t.edit })).toBeVisible();
  },
};

/** @summary Use to check the read-only card on a phone: the title bar, one value under another and "Chỉnh sửa" as an outline pill across the card. Frame 1352:25169. */
export const ViewMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: t.accountInfo })).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.edit })).toBeVisible();
  },
};

/** @summary Use to check the form on desktop after a save with a bad email: two fields a row in the card, the phone grey, the error under the email and "Huỷ" beside "Lưu chỉnh sửa". Frame 1293:27490. */
export const EditingWithErrorDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: saveBadEmail,
};

/** @summary Use to check the birthday field's error on desktop: a day long after today typed into the open birthday, "Ngày sinh không được sau hôm nay" under the field in red. No frame draws it (spec story 15). */
export const BirthdayInFutureDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: saveFutureBirthday,
};

/** @summary Use to check the edit screen on a phone: titled "Chỉnh sửa thông tin", one field a row and "Huỷ" with "Lưu chỉnh sửa" in the sticky bar, with the email error shown. Frame 1352:25245. */
export const EditingWithErrorMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  play: saveBadEmail,
};

/** @summary Use to check an account whose birthday was saved before: the date field is grey and disabled, with the line to contact support under it (the rule note 1294:28247; no frame draws it). */
export const BirthdayLockedDesktop: Story = {
  args: { account: 'locked' },
  globals: { viewport: { value: 'desktop' } },
  play: async (context) => {
    await openForm(context);
    await expect(context.canvas.getByLabelText(t.dob)).toBeDisabled();
    await expect(context.canvas.getByText(t.birthdayLocked)).toBeVisible();
    await expect(context.canvas.getByRole('button', { name: t.save })).toBeDisabled();
  },
};

/** @summary Use to check the locked birthday on the phone's edit screen: the same disabled field and line, with the save button off in the bar. */
export const BirthdayLockedMobile: Story = {
  args: { account: 'locked' },
  globals: { viewport: { value: 'mobile' } },
  play: async (context) => {
    await openForm(context);
    await expect(context.canvas.getByLabelText(t.dob)).toBeDisabled();
    await expect(context.canvas.getByText(t.birthdayLocked)).toBeVisible();
  },
};

/** @summary Use to check the page after a save on desktop: back on the read-only card with the new name, the sidebar showing it too, and the green toast at the top right. Frame 1293:27728. */
export const SavedWithToastDesktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  play: saveName,
};

/** @summary Use to check the page after a save on a phone: the read-only card with the new name and the green toast under the title bar. Frame 1352:25375. */
export const SavedWithToastMobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  play: saveName,
};
