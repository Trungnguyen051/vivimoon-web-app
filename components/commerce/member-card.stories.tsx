import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { TIERS, type Tier } from '@/lib/api/schemas/loyalty';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { MemberCard } from './member-card';

const dict = getDictionary('vi');

/**
 * The member card of the Loyalty Lookup's result, in its frame's width: 480 at 1440 (`1007:3321`), the screen less its gutters
 * at 375 (`1493:66192`). Only Vip Vilenser is drawn; the other three use the colours of their tier tag (designer gap).
 *
 * @summary The member card in each tier's look, and with only a phone.
 */
const meta = {
  title: 'Commerce/MemberCard',
  component: MemberCard,
  args: {
    tier: 'vip-vilenser', tierName: dict.tiers['vip-vilenser'], name: 'Nguyễn Minh Anh', phone: '0938123123', memberSince: '2025-03',
    dict: dict.loyaltyLookup.card,
  },
  decorators: [(Story) => <div className="-mx-2 flex flex-col gap-6 lg:mx-0 lg:w-120"><Story /></div>],
} satisfies Meta<typeof MemberCard>;

export default meta;
type Story = StoryObj<typeof meta>;

/** The two ends of each card's gradient, and its text colour, as the browser paints them. */
const LOOK: Record<Tier, [from: string, to: string, text: string]> = {
  thuong: ['rgb(240, 240, 240)', 'rgb(189, 189, 189)', 'rgb(26, 26, 26)'],
  vilenser: ['rgb(255, 254, 252)', 'rgb(238, 228, 209)', 'rgb(26, 26, 26)'],
  'vip-vilenser': ['rgb(245, 232, 210)', 'rgb(196, 176, 142)', 'rgb(26, 26, 26)'],
  'svip-vilenser': ['rgb(152, 127, 85)', 'rgb(107, 79, 29)', 'rgb(238, 228, 209)'],
};

const everyTier: Story = {
  render: (args) => <>{TIERS.map((tier) => <MemberCard key={tier} {...args} tier={tier} tierName={dict.tiers[tier]} />)}</>,
  play: async ({ canvas }) => {
    for (const tier of TIERS) {
      const card = canvas.getByText(dict.tiers[tier]).closest<HTMLElement>('[data-slot="member-card"]')!;
      const { backgroundImage, color } = getComputedStyle(card);
      const [from, to, text] = LOOK[tier];
      await expect(backgroundImage).toContain(from);
      await expect(backgroundImage).toContain(to);
      await expect(color).toBe(text);
    }
  },
};
/** @summary Use to compare the four tiers' cards at 1440. */
export const EveryTierDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...everyTier };
/** @summary Use to compare the four tiers' cards on a phone. */
export const EveryTierMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...everyTier };

const phoneOnly: Story = {
  args: { tier: 'thuong', tierName: dict.tiers.thuong, name: undefined, memberSince: undefined },
  play: async ({ canvas }) => {
    await expect(canvas.getByText('0938123123')).toBeVisible();
    await expect(canvas.queryByText(dict.loyaltyLookup.card.name)).not.toBeInTheDocument();
  },
};
/** @summary Use when the read left the name and the month out, at 1440: both are hidden, the phone keeps its place. */
export const PhoneOnlyDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...phoneOnly };
/** @summary Use when the read left the name and the month out, on a phone. */
export const PhoneOnlyMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...phoneOnly };
