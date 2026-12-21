import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import type { OtpChallenge } from '@/lib/api/schemas/auth';
import type { ApiError } from '@/lib/api/schemas/common';
import { useAuthStore } from './auth-store';
import { AuthPopupFrame } from './auth-popup';
import { CodeStep } from './code-step';

/**
 * The shared code step in the pop-up, as sign-up reaches it: desktop default `1219:29094`, wrong
 * code `1219:29427`; mobile default `1430:29308`, wrong code `1430:29334`. The step is only reached
 * after a code was sent, so every story feeds it that code as mock data; the project has no
 * network mock. The countdown is held still, so each shot shows the second the frames draw.
 */
const dict = getDictionary('vi');

/** Mock data: the code Zalo carried (no dev code, as outside mock mode), and the API's answer to a wrong one. */
const MOCK = {
  phone: '0938123123',
  challenge: { otpId: 'otp-1', expiresAt: '2026-12-19T08:30:00.000Z', channel: 'zalo' },
  code: '482913',
  wrongCode: { code: 'wrong_code', message: 'That code is wrong', triesLeft: 4 },
} as const satisfies { phone: string; challenge: OtpChallenge; code: string; wrongCode: ApiError };

/**
 * Holds the countdown on the second the story starts at, as the frames draw it: a ticking clock
 * would move the shot. Only its one-second tick is held; `waitFor` polls on a shorter interval.
 */
const realSetInterval = window.setInterval;
const holdCountdown = ((handler: TimerHandler, ms?: number, ...rest: unknown[]) =>
  ms === 1000 ? 0 : realSetInterval(handler, ms, ...rest)) as typeof window.setInterval;

const meta = {
  title: 'Auth/CodeStep',
  component: CodeStep,
  tags: ['!manifest'],
  args: { locale: 'vi', dict: dict.auth, phone: MOCK.phone, purpose: 'signup', challenge: MOCK.challenge, onVerified: fn() },
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3, D4); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useAuthStore.setState({ isOpen: true, step: 'otp', from: 'sign-up', openingId: 1, phone: MOCK.phone, next: undefined });
    window.setInterval = holdCountdown;
    return () => {
      window.setInterval = realSetInterval;
    };
  },
  render: (args) => (
    <AuthPopupFrame dict={args.dict} closeLabel={dict.common.close}>
      <CodeStep {...args} />
    </AuthPopupFrame>
  ),
  // The page behind is an empty one; only the pop-up is under check.
  decorators: [(Story) => <div className="h-[560px]"><Story /></div>],
} satisfies Meta<typeof CodeStep>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });

// The pop-up portals out of the story's canvas, so it is found on the whole page.
const firstBox = () => screen.getByLabelText(fill(dict.auth.otpDigit, { n: 1 }));
const confirm = () => screen.getByRole('button', { name: dict.auth.code.submit });

const defaultState: Story = {
  play: async () => {
    await waitFor(() => expect(firstBox()).toHaveFocus());
    await expect(screen.getByText(/Zalo/)).toHaveTextContent('0938 123 123');
    await expect(confirm()).toBeDisabled();
    await expect(screen.queryByRole('button', { name: dict.auth.code.resend })).not.toBeInTheDocument();
  },
};

const wrongCode: Story = {
  args: { code: MOCK.code, refusal: MOCK.wrongCode },
  play: async () => {
    // As the frames draw it, no box holds focus: wait for the pop-up to focus the first, then let go.
    await waitFor(() => expect(firstBox()).toHaveFocus());
    firstBox().blur();
    await expect(screen.getByRole('alert')).toHaveTextContent(fill(dict.auth.code.wrongCode.other, { count: MOCK.wrongCode.triesLeft }));
    await expect(confirm()).toBeEnabled();
  },
};

const resendRow: Story = {
  args: { secondsLeft: 0 },
  play: async () => {
    await waitFor(() => expect(firstBox()).toHaveFocus());
    firstBox().blur();
    await expect(screen.getByRole('button', { name: dict.auth.code.resend })).toBeEnabled();
    await expect(screen.getByRole('button', { name: dict.auth.code.viaSms })).toBeEnabled();
  },
};

/** @summary Check this for what a shopper meets right after a code is sent on desktop: where it went, the first box focused, a minute to wait. Frame 1219:29094. */
export const DefaultDesktop: Story = { ...at('desktop'), ...defaultState };
/** @summary Check this for how a refused code reads on desktop: the tries left, with the countdown kept rather than the resend row (designer gap 8). Frame 1219:29427. */
export const WrongCodeDesktop: Story = { ...at('desktop'), ...wrongCode };
/** @summary Check this for the two ways to ask again once the minute is up on desktop: the same channel, or SMS. The resend row of frame 1219:29427. */
export const ResendRowDesktop: Story = { ...at('desktop'), ...resendRow };
/** @summary Check this for what a shopper meets right after a code is sent on a phone: smaller boxes spread across the pop-up. Frame 1430:29308. */
export const DefaultMobile: Story = { ...at('mobile'), ...defaultState };
/** @summary Check this for how a refused code reads on a phone: the tries left, with the countdown kept rather than the resend row (designer gap 8). Frame 1430:29334. */
export const WrongCodeMobile: Story = { ...at('mobile'), ...wrongCode };
/** @summary Check this for the two ways to ask again once the minute is up on a phone, where "Nhận mã qua SMS" wraps to its own line. The resend row of frame 1430:29334. */
export const ResendRowMobile: Story = { ...at('mobile'), ...resendRow };
