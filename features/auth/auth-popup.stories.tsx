import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatPhone } from '@/lib/utils/format';
import type { ApiError } from '@/lib/api/schemas/common';
import { useToastStore } from '@/features/toast/toast-store';
import { useAuthStore } from './auth-store';
import { AuthPopup, AuthPopupFrame } from './auth-popup';
import { SignInStep } from './sign-in-step';

/**
 * The sign-in pop-up over a page, as its frames draw it: desktop default `1219:25983`, filled
 * `1219:26335`, wrong details `1219:26687`; mobile default `1429:29159`, filled `1429:29206`,
 * wrong details `1429:29253`. No frame draws the lock (designer gap 7): it is the wrong-details
 * frame with the lock's sentence. The project has no network mock, so a refused sign-in is fed to
 * the step as a mock API answer instead of being sent.
 */
const dict = getDictionary('vi');

const meta = {
  title: 'Auth/AuthPopup',
  component: AuthPopup,
  args: { locale: 'vi', dict: dict.auth, shared: dict, closeLabel: dict.common.close },
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3, D4); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useToastStore.setState({ toast: null, open: false });
    useAuthStore.setState({ isOpen: true, step: 'sign-in', openingId: 1, phone: undefined, next: undefined });
  },
  // The page behind is an empty one; only the pop-up is under check.
  decorators: [(Story) => <div className="h-[760px]"><Story /></div>],
} satisfies Meta<typeof AuthPopup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Mock data: the phone and password the frames show, and the API's two refusals. */
const MOCK = {
  phone: '0938123123',
  password: 'matkhau1',
  wrongDetails: { code: 'wrong_credentials', message: 'Wrong phone or password', triesLeft: 4 },
  // 14:30 in the browser's own zone, so the shot is the same on any machine.
  locked: { code: 'rate_limited', message: 'Too many tries', lockedUntil: new Date(2026, 11, 19, 14, 30).toISOString() },
} as const satisfies Record<string, unknown> & { wrongDetails: ApiError; locked: ApiError };

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

// The pop-up portals out of the story's canvas, so it is found on the whole page.
const defaultState: Story = {
  play: async () => {
    await waitFor(() => expect(screen.getByLabelText(dict.auth.phone)).toHaveFocus());
    await expect(screen.getByLabelText(dict.auth.phone)).toHaveValue('');
    await expect(screen.getByRole('button', { name: dict.auth.submitSignIn })).toBeDisabled();
  },
};

/** The step with its fields filled, and a refusal if one is given. */
const filled = (refusal?: ApiError): Story => ({
  render: (args) => (
    <AuthPopupFrame dict={args.dict} closeLabel={args.closeLabel}>
      <SignInStep locale={args.locale} dict={args.dict} phone={MOCK.phone} password={MOCK.password} refusal={refusal} />
    </AuthPopupFrame>
  ),
  play: async () => {
    // As the frames draw it, no field holds focus: wait for the pop-up to focus the phone, then let go.
    await waitFor(() => expect(screen.getByLabelText(dict.auth.phone)).toHaveFocus());
    screen.getByLabelText(dict.auth.phone).blur();
    await expect(screen.getByLabelText(dict.auth.phone)).toHaveValue(formatPhone(MOCK.phone));
    const submit = screen.getByRole('button', { name: dict.auth.submitSignIn });
    if (refusal?.code === 'rate_limited') await expect(submit).toBeDisabled();
    else await expect(submit).toBeEnabled();
    if (refusal) await expect(screen.getByRole('alert')).toBeVisible();
  },
});

/** Stories that feed the step mock data through props: a harness for the drawn states, not a way to use the pop-up. */
const harness = { tags: ['!manifest'] };

/** @summary How the pop-up opens from the header on desktop: phone focused, button off. Frame 1219:25983. */
export const DefaultDesktop: Story = { ...at('desktop'), ...defaultState };
/** @summary Both fields valid on desktop, so "Đăng nhập" turns gold. Frame 1219:26335. */
export const FilledDesktop: Story = { ...at('desktop'), ...harness, ...filled() };
/** @summary The API refused the details on desktop: both fields red, the tries left under the password. Frame 1219:26687. */
export const WrongDetailsDesktop: Story = { ...at('desktop'), ...harness, ...filled(MOCK.wrongDetails) };
/** @summary The API locked sign-in on desktop: the lock's time in the red line, button off (no frame; designer gap 7). */
export const LockedDesktop: Story = { ...at('desktop'), ...harness, ...filled(MOCK.locked) };
/** @summary How the pop-up opens from the header on mobile: centred 343px, phone focused, button off. Frame 1429:29159. */
export const DefaultMobile: Story = { ...at('mobile'), ...defaultState };
/** @summary Both fields valid on mobile, so "Đăng nhập" turns gold. Frame 1429:29206. */
export const FilledMobile: Story = { ...at('mobile'), ...harness, ...filled() };
/** @summary The API refused the details on mobile: the red line wraps under the password. Frame 1429:29253. */
export const WrongDetailsMobile: Story = { ...at('mobile'), ...harness, ...filled(MOCK.wrongDetails) };
/** @summary The API locked sign-in on mobile: the lock's time in the red line, button off (no frame; designer gap 7). */
export const LockedMobile: Story = { ...at('mobile'), ...harness, ...filled(MOCK.locked) };
