import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { TierBadge, TierTag, tiers, type Tier } from './tier';

const names: Record<Tier, string> = {
  thuong: 'Thường',
  vilenser: 'Vilenser',
  'vip-vilenser': 'Vip Vilenser',
  'svip-vilenser': 'SVip Vilenser',
};

/** Mirrors the kit's "Bagde hạng thẻ" and "Tag hạng thẻ" frames: the four tiers in a row each. */
const meta = { title: 'UI/Tier', component: TierBadge, args: { tier: 'thuong', label: 'Thường' } } satisfies Meta<typeof TierBadge>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Badges: Story = {
  render: () => (
    <div className="flex items-start gap-12 bg-neutral-6 p-6 pb-16">
      {tiers.map((t) => (
        <TierBadge key={t} tier={t} label={names[t]} />
      ))}
    </div>
  ),
};

export const Tags: Story = {
  render: () => (
    <div className="flex items-center gap-12 bg-neutral-6 p-6">
      {tiers.map((t) => (
        <TierTag key={t} tier={t}>
          {names[t]}
        </TierTag>
      ))}
    </div>
  ),
};
