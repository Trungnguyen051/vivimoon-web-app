import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, fn, screen, userEvent, waitFor } from 'storybook/test';
import { holdCountdown } from '@/.storybook/hold-countdown';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import type { OtpChallenge } from '@/lib/api/schemas/auth';
import type { ApiError } from '@/lib/api/schemas/common';
import { LG_UP } from '@/lib/utils/breakpoints';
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

const meta = {
  title: 'Auth/CodeStep',
  component: CodeStep,
  tags: ['!manifest'],
  args: { locale: 'vi', dict: dict.auth, phone: MOCK.phone, purpose: 'signup', challenge: MOCK.challenge, onVerified: fn(), onChangePhone: fn() },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3, D4); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/about' } } },
  beforeEach: () => {
    useAuthStore.setState({ isOpen: true, step: 'otp', from: 'sign-up', openingId: 1, phone: MOCK.phone, next: undefined });
    return holdCountdown();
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
const field = () => screen.getByLabelText<HTMLInputElement>(dict.auth.otpCode);
/** Which drawn box is darkened, from 1; the boxes are for the eye, so they are found by their slot. */
const activeBox = () => [...document.querySelectorAll('[data-slot="input-otp-slot"]')].findIndex((box) => box.getAttribute('data-active') === 'true') + 1;
const confirm = () => screen.getByRole('button', { name: dict.auth.code.submit });

const defaultState: Story = {
  play: async () => {
    await waitFor(() => expect(field()).toHaveFocus());
    await expect(screen.getByText(/Zalo/)).toHaveTextContent('0938 123 123');
    await expect(confirm()).toBeDisabled();
    await expect(screen.queryByRole('button', { name: dict.auth.code.resend })).not.toBeInTheDocument();
  },
};

const wrongCode: Story = {
  args: { code: MOCK.code, refusal: MOCK.wrongCode },
  play: async () => {
    // As the frames draw it, no box holds focus: wait for the pop-up to focus the first, then let go.
    await waitFor(() => expect(field()).toHaveFocus());
    field().blur();
    const line = screen.getByRole('alert');
    await expect(line).toHaveTextContent(fill(dict.auth.code.wrongCode.other, { count: MOCK.wrongCode.triesLeft }));
    // Body 12 on a phone and Body 14 on desktop, beside a 20px icon.
    const { fontSize, lineHeight } = getComputedStyle(line);
    const iconWidth = getComputedStyle(line.querySelector('svg')!).width;
    await expect([fontSize, lineHeight, iconWidth]).toEqual(window.matchMedia(LG_UP).matches ? ['14px', '20px', '20px'] : ['12px', '16px', '20px']);
    await expect(confirm()).toBeEnabled();
  },
};

const resendRow: Story = {
  args: { secondsLeft: 0 },
  play: async () => {
    await waitFor(() => expect(field()).toHaveFocus());
    field().blur();
    await expect(screen.getByRole('button', { name: dict.auth.code.resend })).toBeEnabled();
    await expect(screen.getByRole('button', { name: dict.auth.code.viaSms })).toBeEnabled();
  },
};

const filled: Story = {
  play: async () => {
    await waitFor(() => expect(field()).toHaveFocus());
    // As SMS autofill does it: the whole code set at once.
    fireEvent.change(field(), { target: { value: '123456' } });
    await waitFor(() => expect(field()).toHaveValue('123456'));
    // Pasted over it, the way a message writes it.
    await userEvent.paste('482 913');
    await waitFor(() => expect(field()).toHaveValue('482913'));
    await waitFor(() => expect(activeBox()).toBe(6));
    await expect(confirm()).toBeEnabled();
  },
};

/**
 * One key, then the box it lands on. The library draws the box and moves the field's selection a
 * tick apart, so both are awaited: a next key sent in between would act on the old selection.
 * The 60 ms before each key let `input-otp` finish: it re-reads the selection up to 50 ms after a digit
 * changes, and an arrow key that meets that re-read is lost (the box jumps back; red in CI, 22 Dec).
 */
async function press(key: string, box: number) {
  await userEvent.keyboard(key, { delay: 60 });
  await waitFor(() => expect([field().selectionStart, activeBox()]).toEqual([box - 1, box]));
}

const editing: Story = {
  play: async () => {
    await waitFor(() => expect(field()).toHaveFocus());
    await press('482913', 6);
    await press('{Backspace}', 6);
    await press('{Backspace}', 5);
    await expect(field()).toHaveValue('4829');
    await press('{ArrowLeft}', 4);
    await press('{ArrowLeft}', 3);
    // Typing over a digit replaces it and moves on.
    await press('7', 4);
    await expect(field()).toHaveValue('4879');
    await press('{ArrowLeft}', 3);
  },
};

const resent: Story = {
  args: { code: MOCK.code, secondsLeft: 0, send: async () => ({ ok: true, data: MOCK.challenge }) },
  play: async () => {
    await waitFor(() => expect(field()).toHaveFocus());
    await userEvent.click(screen.getByRole('button', { name: dict.auth.code.resend }));
    await waitFor(() => expect(field()).toHaveValue(''));
    await waitFor(() => expect(field()).toHaveFocus());
    await waitFor(() => expect(activeBox()).toBe(1));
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
/** @summary Check this for a complete code on desktop, filled in by the phone or pasted with spaces: "Xác nhận" turns on and waits to be pressed. */
export const FilledDesktop: Story = { ...at('desktop'), ...filled };
/** @summary Check this for a complete code on a phone, filled in by SMS autofill or pasted with spaces. */
export const FilledMobile: Story = { ...at('mobile'), ...filled };
/** @summary Check this for fixing one digit with the keyboard: Backspace deletes back, the arrows move and typing replaces; the darkened box is the one being changed. */
export const EditingDesktop: Story = { ...at('desktop'), ...editing };
/** @summary Check this for fixing one digit on a phone: the darkened box among the smaller ones is the digit the next key replaces. */
export const EditingMobile: Story = { ...at('mobile'), ...editing };
/** @summary Check this for what follows "Gửi lại mã": the boxes empty, the first darkened again, and a new minute to wait. */
export const ResentDesktop: Story = { ...at('desktop'), ...resent };
/** @summary Check this for what follows "Gửi lại mã" on a phone: the boxes empty, the first darkened again so the keyboard stays up, and a new minute to wait. */
export const ResentMobile: Story = { ...at('mobile'), ...resent };
