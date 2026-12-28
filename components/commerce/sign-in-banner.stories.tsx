import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SignInBanner } from './sign-in-banner';

const dict = getDictionary('vi');

/** The guest's sign-in banner in the cart's voucher card and pop-up: desktop `1097:65897`, mobile `1131:8468`. */
const meta = {
  title: 'Commerce/SignInBanner',
  component: SignInBanner,
  args: { dict: dict.signInBanner, onSignIn: fn() },
  decorators: [(Story) => <div className="w-[343px] max-w-[calc(100vw-2rem)] lg:w-[454px]"><Story /></div>],
} satisfies Meta<typeof SignInBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

const play: Story['play'] = async ({ canvas, userEvent, args }) => {
  await expect(canvas.getByText(dict.signInBanner.title)).toBeVisible();
  await userEvent.click(canvas.getByRole('button', { name: dict.signInBanner.action }));
  await expect(args.onSignIn).toHaveBeenCalledOnce();
};

/** @summary Use it for a signed-out shopper: the text at the left and "Đăng nhập" at the right. Frame 1097:65897. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, play };
/** @summary The banner on a phone, with the button under the text. Frame 1131:8468. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, play };
