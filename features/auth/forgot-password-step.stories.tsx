import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatPhone } from '@/lib/utils/format';
import type { ApiError } from '@/lib/api/schemas/common';
import { useToastStore } from '@/features/toast/toast-store';
import { useAuthStore } from './auth-store';
import { AuthPopup, AuthPopupFrame } from './auth-popup';
import { ForgotPasswordStep, NewPasswordStep } from './forgot-password-step';

/**
 * Forgot password in the pop-up over a page, as its frames draw it: forgot password desktop
 * `1219:27743`, mobile `1421:27442`, not registered `1421:27768`; new password desktop `1219:28076`,
 * mobile `1421:28417`, mismatch `1421:28744`. Desktop has no "not registered" or "mismatch" frame:
 * those mirror the mobile states (gap list #311). The code step between them is the shared one,
 * in its own stories. The project has no network mock, so the API's answers are fed as mock data.
 */
const dict = getDictionary('vi');

const meta = {
  title: 'Auth/ForgotPasswordStep',
  component: AuthPopup,
  args: { locale: 'vi', dict: dict.auth, shared: dict, closeLabel: dict.common.close },
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3, D4); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useToastStore.setState({ toast: null, open: false });
    useAuthStore.setState({ isOpen: true, step: 'forgot-password', from: 'sign-in', openingId: 1, phone: MOCK.phone, next: undefined });
  },
  // The page behind is an empty one; only the pop-up is under check.
  decorators: [(Story) => <div className="h-[760px]"><Story /></div>],
} satisfies Meta<typeof AuthPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: the phones and passwords the frames show, and the API's "no account with this phone". */
const MOCK = {
  phone: '0938123123',
  unknownPhone: '0938999999',
  noAccount: { code: 'no_account', message: 'No account with this phone', field: 'identifier' },
  resetToken: 'rst-1',
  password: 'matkhau1',
  mismatch: 'matkhau',
} as const satisfies { noAccount: ApiError } & Record<string, unknown>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

/** Stories that feed a step mock data through props: a harness for the drawn states, not a way to use the pop-up. */
const harness = { tags: ['!manifest'] };

// The pop-up portals out of the story's canvas, so it is found on the whole page.
const phoneField = () => screen.getByLabelText(dict.auth.phone);
const sendCode = () => screen.getByRole('button', { name: dict.auth.forgot.submit });
const newPassword = () => screen.getByLabelText(dict.auth.reset.password);
const confirmPassword = () => screen.getByLabelText(dict.auth.reset.confirm);
const update = () => screen.getByRole('button', { name: dict.auth.reset.submit });

const forgotDefault: Story = {
  play: async () => {
    // As the frames draw it, no field holds focus: wait for the pop-up to focus the phone, then let go.
    await waitFor(() => expect(phoneField()).toHaveFocus());
    phoneField().blur();
    await expect(phoneField()).toHaveValue(formatPhone(MOCK.phone));
    await expect(sendCode()).toBeEnabled();
  },
};

const notRegistered: Story = {
  render: () => (
    <AuthPopupFrame dict={dict.auth} closeLabel={dict.common.close}>
      <ForgotPasswordStep locale="vi" dict={dict.auth} phone={MOCK.unknownPhone} onPhoneChange={() => {}} onCodeSent={() => {}} refusal={MOCK.noAccount} />
    </AuthPopupFrame>
  ),
  play: async () => {
    await waitFor(() => expect(phoneField()).toHaveFocus());
    phoneField().blur();
    await expect(screen.getByRole('alert')).toHaveTextContent(dict.auth.forgot.noAccount);
    await expect(sendCode()).toBeDisabled();
    await expect(screen.getByRole('button', { name: dict.auth.signUpNow })).toBeEnabled();
  },
};

const newPasswordStep = (confirm: string): Story => ({
  ...harness,
  beforeEach: () => {
    useAuthStore.setState({ step: 'new-password', from: 'otp' });
  },
  render: () => (
    <AuthPopupFrame dict={dict.auth} closeLabel={dict.common.close}>
      <NewPasswordStep locale="vi" dict={dict.auth} phone={MOCK.phone} resetToken={MOCK.resetToken} password={MOCK.password} confirm={confirm} />
    </AuthPopupFrame>
  ),
});

/** @summary Check this for how forgot password first looks on desktop, opened the real way with the phone carried over from sign-in: "Gửi mã OTP" on, the Zalo line under it. Frame 1219:27743. */
export const ForgotPasswordDesktop: Story = { ...at('desktop'), ...forgotDefault };
/** @summary Check this for how desktop tells a shopper the phone has no account and offers sign-up instead; no desktop frame exists, so it mirrors the mobile one. Frame 1421:27768. */
export const NotRegisteredDesktop: Story = { ...at('desktop'), ...harness, ...notRegistered };
/** @summary Check this for how forgot password first looks on a phone, opened the real way with the phone carried over from sign-in. Frame 1421:27442. */
export const ForgotPasswordMobile: Story = { ...at('mobile'), ...forgotDefault };
/** @summary Check this for the way out offered to a shopper whose phone has no account: the red line under the phone, the button off, and "Đăng ký ngay". Frame 1421:27768. */
export const NotRegisteredMobile: Story = { ...at('mobile'), ...harness, ...notRegistered };

/** @summary Check this for the new-password step on desktop as drawn: the first password typed, the second field focused and empty, "Cập nhật mật khẩu" off. Frame 1219:28076. */
export const NewPasswordDesktop: Story = {
  ...at('desktop'),
  ...newPasswordStep(''),
  play: async () => {
    await waitFor(() => expect(newPassword()).toHaveFocus());
    confirmPassword().focus();
    await expect(update()).toBeDisabled();
  },
};
/** @summary Check this for the new-password step on a phone as drawn: both passwords typed and matching, "Cập nhật mật khẩu" on. Frame 1421:28417. */
export const NewPasswordMobile: Story = {
  ...at('mobile'),
  ...newPasswordStep(MOCK.password),
  play: async () => {
    await waitFor(() => expect(newPassword()).toHaveFocus());
    newPassword().blur();
    await expect(update()).toBeEnabled();
  },
};

/** The second password differs and has lost focus, so the mismatch shows under it. */
const mismatchPlay: Story['play'] = async () => {
  await waitFor(() => expect(newPassword()).toHaveFocus());
  confirmPassword().focus();
  confirmPassword().blur();
  await expect(await screen.findByText(dict.auth.reset.mismatch)).toBeInTheDocument();
  await expect(update()).toBeDisabled();
};

/** @summary Check this for how desktop shows two passwords that do not match once the second loses focus; no desktop frame exists, so it mirrors the mobile one. Frame 1421:28744. */
export const MismatchDesktop: Story = { ...at('desktop'), ...newPasswordStep(MOCK.mismatch), play: mismatchPlay };
/** @summary Check this for how a phone shows two passwords that do not match: the red line under the second field, the button off. Frame 1421:28744. */
export const MismatchMobile: Story = { ...at('mobile'), ...newPasswordStep(MOCK.mismatch), play: mismatchPlay };
