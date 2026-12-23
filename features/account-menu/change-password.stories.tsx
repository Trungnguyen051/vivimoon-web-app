import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http } from 'msw';
import { expect, screen, waitFor } from 'storybook/test';
import { fail } from '@/.storybook/handlers';
import { users } from '@/content/mock';
import { resetMockAuthState } from '@/lib/api/resources/auth/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { useSessionStore } from '@/features/session/session-store';
import { changePasswordDict } from './change-password-dict';
import { useChangePassword } from './change-password';

const dict = getDictionary('vi');
const t = dict.accountMenu.changePassword;

/** The house mock member `u-001` (`content/mock/users.ts`), whose password is `vivimoon123`. */
const MEMBER = { id: 'u-001', name: 'Nguyễn Thị Mai', phone: '0912345678' };

/** A control that opens the pop-up the way the menu's row and the sidebar's do: `open` on the control, `dialog` beside it. */
function ChangePasswordControl() {
  const changePassword = useChangePassword('vi', changePasswordDict(dict), dict.common.close);
  return (
    <>
      <button type="button" onClick={changePassword.open} className="rounded-full border border-neutral-1 px-4 py-2 text-body-14 text-neutral-1">
        {dict.accountMenu.rows['change-password']}
      </button>
      {changePassword.dialog}
    </>
  );
}

/**
 * The change-password pop-up, opened through `useChangePassword` as the Account Menu's row and the sidebar's open it.
 * Desktop `1294:27665` (wrong password `1294:27776`), mobile `1352:25462` (`1352:25549`). The pop-up reads the account
 * and sends the change over `/api/account`, answered by Mock Service Worker from the identity mock (`.storybook/handlers.ts`),
 * so a wrong password and a repeated one are the mock's own answers. The page behind is an empty one: only the pop-up is under check.
 *
 * @summary The change-password pop-up at 1440 and 375: empty, filled, a repeat that differs, a wrong password, a lock and an account with no password.
 */
const meta = {
  title: 'Account/ChangePassword',
  component: ChangePasswordControl,
  // Contrast rule off until the owner rules on the Figma colour contrast of the blue "Quên mật khẩu?" link and the white on gold of the button
  // (docs/reports/a11y-design-violations.md D4 and D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/account/profile' } } },
  decorators: [(Story) => <div className="h-[760px]"><Story /></div>],
  beforeEach: () => {
    // Each story starts with the mock's tries unspent and the member signed in.
    resetMockAuthState();
    useSessionStore.setState({ user: MEMBER, status: 'authenticated' });
  },
} satisfies Meta<typeof ChangePasswordControl>;

export default meta;
type Story = StoryObj<typeof meta>;
type Play = NonNullable<Story['play']>;
type Context = Parameters<Play>[0];

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

/** Opens the pop-up and waits until it is at rest with its fields in; the pop-up portals out of the canvas, so it is found on the whole page. */
async function open({ canvas, userEvent }: Context) {
  await userEvent.click(canvas.getByRole('button', { name: dict.accountMenu.rows['change-password'] }));
  const popup = await screen.findByRole('dialog', { name: t.title });
  await waitFor(() => expect(popup).not.toHaveAttribute('data-starting-style'));
  await screen.findByLabelText(t.next);
  // The first field takes focus once the fields are in; let go of it, so no ring is in the shot.
  await waitFor(() => expect(document.activeElement?.tagName).toBe('INPUT'));
  rest();
}

const field = (label: string) => screen.getByLabelText(label);
/** A tap leaves no ring on the field, and the frames draw none. */
const rest = () => (document.activeElement as HTMLElement | null)?.blur();

/** Types the three fields; `current` is left out for an account with no password. */
async function fillIn({ userEvent }: Context, values: { current?: string; next: string; repeat: string }) {
  if (values.current !== undefined) await userEvent.type(field(t.current), values.current);
  await userEvent.type(field(t.next), values.next);
  await userEvent.type(field(t.repeat), values.repeat);
}

const empty: Play = async (context) => {
  await open(context);
  await expect(field(t.current)).toHaveValue('');
  await expect(screen.getByRole('button', { name: t.submit })).toBeDisabled();
  await expect(screen.queryByRole('button', { name: /huỷ/i })).not.toBeInTheDocument();
  rest();
};

const filled: Play = async (context) => {
  await open(context);
  await fillIn(context, { current: 'vivimoon123', next: 'brandnew1', repeat: 'brandnew1' });
  await expect(screen.getByRole('button', { name: t.submit })).toBeEnabled();
  rest();
};

const mismatch: Play = async (context) => {
  await open(context);
  await fillIn(context, { current: 'vivimoon123', next: 'brandnew1', repeat: 'brandnew2' });
  rest();
  await expect(await screen.findByText(t.mismatch)).toBeVisible();
  await expect(field(t.repeat)).toBeInvalid();
};

const wrongPassword: Play = async (context) => {
  await open(context);
  await fillIn(context, { current: 'not-the-password1', next: 'brandnew1', repeat: 'brandnew1' });
  await context.userEvent.click(screen.getByRole('button', { name: t.submit }));
  await expect(await screen.findByText(t.wrong)).toBeVisible();
  // The member stays signed in, and the pop-up stays open.
  await expect(useSessionStore.getState().status).toBe('authenticated');
  await expect(screen.getByRole('dialog', { name: t.title })).toBeVisible();
  rest();
};

/**
 * The mock's own answer to a fifth wrong try is the lock; a story forces it with the API's answer instead of typing five wrong passwords.
 * The lock ends at 17:30 in the machine's own zone, so the line reads "17:30" on a laptop and on the UTC runner alike.
 */
const locked: NonNullable<Story['beforeEach']> = ({ msw }) => {
  msw.use(http.patch('/api/account', () => fail('rate_limited', 'Too many tries. Try again later', { lockedUntil: new Date(2030, 0, 1, 17, 30).toISOString() })));
};
const lockedPlay: Play = async (context) => {
  await open(context);
  await fillIn(context, { current: 'not-the-password1', next: 'brandnew1', repeat: 'brandnew1' });
  await context.userEvent.click(screen.getByRole('button', { name: t.submit }));
  await expect(await screen.findByText(/Vui lòng thử lại sau/)).toBeVisible();
  await expect(screen.getByRole('button', { name: t.submit })).toBeDisabled();
  rest();
};

/** An account with no password: the identity mock says so on the account read. No seed lacks one, so one is added for this reset only. */
const noPassword: NonNullable<Story['beforeEach']> = () => {
  const lan = { id: 'u-nopass', phone: '', email: 'lan@example.vn', name: 'Lan', createdAt: '2026-01-15T09:00:00.000Z' };
  users.push(lan);
  resetMockAuthState();
  users.pop();
  useSessionStore.setState({ user: lan, status: 'authenticated' });
};
const noPasswordPlay: Play = async (context) => {
  await open(context);
  await expect(screen.queryByLabelText(t.current)).not.toBeInTheDocument();
  await fillIn(context, { next: 'brandnew1', repeat: 'brandnew1' });
  await expect(screen.getByRole('button', { name: t.submit })).toBeEnabled();
  rest();
};

/** @summary The pop-up as a member first sees it on a wide screen: the rule, three empty fields and the button off. Frame 1294:27665. */
export const EmptyDesktop: Story = { ...at('desktop'), play: empty };
/** @summary The pop-up as a member first sees it on a phone: the kit's 343px pop-up, centred, no cancel. Frame 1352:25462. */
export const EmptyMobile: Story = { ...at('mobile'), play: empty };

/** @summary Use to check the button once everything is filled and the new password meets the rule: it turns on (no frame draws it). */
export const FilledDesktop: Story = { ...at('desktop'), play: filled };
/** @summary The filled pop-up on a phone, the button on. */
export const FilledMobile: Story = { ...at('mobile'), play: filled };

/** @summary A repeat that differs: "Mật khẩu nhập lại không khớp" under it once the field is left (the note says so; no frame draws it). */
export const MismatchDesktop: Story = { ...at('desktop'), play: mismatch };
/** @summary The mismatch on a phone. */
export const MismatchMobile: Story = { ...at('mobile'), play: mismatch };

/** @summary A wrong current password sent: the red line under the first field and the member still signed in. Frame 1294:27776. */
export const WrongPasswordDesktop: Story = { ...at('desktop'), play: wrongPassword };
/** @summary The wrong password on a phone. Frame 1352:25549. */
export const WrongPasswordMobile: Story = { ...at('mobile'), play: wrongPassword };

/** @summary After too many wrong tries: the API's lock time in a red line under the first field, the button off (no frame draws it; the note says 5 tries, 15 minutes). */
export const LockedDesktop: Story = { ...at('desktop'), beforeEach: locked, play: lockedPlay };
/** @summary The lock on a phone. */
export const LockedMobile: Story = { ...at('mobile'), beforeEach: locked, play: lockedPlay };

/** @summary An account with no password (`hasPassword: false`): no current-password field, and none is sent. */
export const NoPasswordDesktop: Story = { ...at('desktop'), beforeEach: noPassword, play: noPasswordPlay };
/** @summary The no-password account on a phone. */
export const NoPasswordMobile: Story = { ...at('mobile'), beforeEach: noPassword, play: noPasswordPlay };
