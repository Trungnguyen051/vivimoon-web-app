import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { TIERS, type Tier } from '@/lib/api/schemas/loyalty';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { TierTable } from './tier-table';

const dict = getDictionary('vi');
const t = dict.loyaltyClub.tiers;

/**
 * What each member tier needs and gives, from the club read: a table at 1440 (`1007:3034`), a row of cards to swipe at 375
 * (`1139:11891`). The two share their values, so they cannot disagree.
 *
 * @summary The four member tiers compared, at 1440 and 375.
 */
const meta = {
  title: 'Commerce/TierTable',
  component: TierTable,
  args: { tiers: (await mockLoyalty.club()).tiers, locale: 'vi', dict: t, tierNames: dict.tiers },
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta<typeof TierTable>;

export default meta;
type Story = StoryObj<typeof meta>;

/** Each tier's fill as the browser paints it: its cells in the table, its card on a phone. */
const FILLS: Record<Tier, { cell: string; card: string }> = {
  thuong: { cell: 'rgb(229, 229, 229)', card: 'rgb(245, 245, 245)' },
  vilenser: { cell: 'rgb(238, 228, 209)', card: 'rgb(244, 240, 232)' },
  'vip-vilenser': { cell: 'rgb(196, 176, 142)', card: 'rgb(238, 228, 209)' },
  'svip-vilenser': { cell: 'rgb(107, 79, 29)', card: 'rgb(196, 176, 142)' },
};

/** @summary Use for the tier table at 1440 (`1007:3034`): each row a card, each tier a column in its own colour. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    const rows = canvas.getAllByRole('row').slice(1);
    await expect(rows).toHaveLength(3);
    for (const row of rows) {
      const cells = [...row.querySelectorAll('td')];
      await expect(cells.map((cell) => getComputedStyle(cell).backgroundColor)).toEqual(TIERS.map((tier) => FILLS[tier].cell));
      await expect(cells.map((cell) => getComputedStyle(cell).color)).toEqual(['rgb(26, 26, 26)', 'rgb(26, 26, 26)', 'rgb(26, 26, 26)', 'rgb(255, 255, 255)']);
    }
    await expect(canvas.queryByText(t.footnote)).not.toBeVisible();
  },
};

/** @summary Use for the tiers on a phone (`1139:11891`): four cards to swipe, or to scroll with the arrow keys, and the footnote. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3, D11); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  play: async ({ canvas }) => {
    const row = canvas.getByRole('group', { name: t.title });
    const cards = canvas.getAllByRole('heading', { level: 3 }).map((heading) => heading.parentElement!);
    await expect(cards.map((card) => getComputedStyle(card).backgroundColor)).toEqual(TIERS.map((tier) => FILLS[tier].card));
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
    await expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);
    await expect(canvas.getByText(t.footnote)).toBeVisible();
  },
};
