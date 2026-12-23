import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { JoinBanner } from './join-banner';

const dict = getDictionary('vi').loyaltyClub.banner;

/**
 * The invitation near the foot of the Loyalty Lookup page, edge to edge: words at the right at 1440 (`1007:3143`), at the
 * foot at 375 (`1139:12028`).
 *
 * @summary The member club's join banner, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/JoinBanner',
  component: JoinBanner,
  args: { dict, shopHref: '/vi/products', onLookUp: fn() },
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  play: async ({ args, canvas, userEvent }) => {
    await expect(canvas.getByRole('link', { name: dict.shop })).toHaveAttribute('href', '/vi/products');
    const lookUp = canvas.getByRole('button', { name: dict.lookUp });
    await userEvent.click(lookUp);
    await expect(args.onLookUp).toHaveBeenCalledOnce();
    // For the picture: no focus ring left on the button.
    lookUp.blur();
  },
} satisfies Meta<typeof JoinBanner>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for the banner at 1440 (`1007:3143`): the buttons side by side. */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } } };
/** @summary Use for the banner on a phone (`1139:12028`): the buttons stacked, the picture fading under the words. */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } } };
