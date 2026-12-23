import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { addSpend, mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { TIERS, type LoyaltyLookup, type Tier } from '@/lib/api/schemas/loyalty';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SpendPanel } from './spend-panel';

const dict = getDictionary('vi');

/** The house mock member whose spend each story adds to, from nothing: the shares and the amounts left are the mock backend's own. */
const NEW_MEMBER = { id: 'u-003', phone: '0901234567' };
/** A spend on the way through each tier; Vip Vilenser's is the frames'. */
const SPEND: Record<Tier, number> = { thuong: 900_000, vilenser: 2_150_000, 'vip-vilenser': 6_250_000, 'svip-vilenser': 12_000_000 };

/** The mock's result at one total spend. The preview puts the mock back to its seed before each story. */
async function at(spend: number) {
  const now = (await mockLoyalty.ownLookup(NEW_MEMBER.id))!.totalSpend;
  addSpend(NEW_MEMBER.phone, spend - now);
  return (await mockLoyalty.ownLookup(NEW_MEMBER.id))!;
}

/**
 * The spend panel of the Loyalty Lookup's result, in its frame's width: 696 at 1440 (`1007:3362`), the screen less its gutters
 * at 375 (`1493:66215`). Only Vip Vilenser at 6.250.000₫ is drawn; the top tier's full bar and its line are the spec's.
 *
 * @summary The spend panel in each tier, and with no delivered order.
 */
const meta = {
  title: 'Commerce/SpendPanel',
  component: SpendPanel,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3: the grey names of tiers not reached); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { tier: 'thuong', tiers: [], totalSpend: 0, locale: 'vi', dict },
  decorators: [(Story) => <div className="-mx-2 flex flex-col gap-6 lg:mx-0 lg:w-174"><Story /></div>],
  render: (args, { loaded }) => <>{(loaded.results as LoyaltyLookup[]).map((result) => <SpendPanel key={result.tier} {...args} {...result} />)}</>,
} satisfies Meta<typeof SpendPanel>;

export default meta;
type Story = StoryObj<typeof meta>;

const box = (el: Element) => el.getBoundingClientRect();
const slot = (root: Element, name: string) => root.querySelector(`[data-slot="${name}"]`)!;

/** Every medal, name and bar in its frame's place: the px of the frame's own track, 632 wide on desktop and 309 on a phone. */
const everyTier = (medals: number[], filled: Record<Tier, number>): Story => ({
  loaders: [
    async () => {
      const results: LoyaltyLookup[] = [];
      for (const tier of TIERS) results.push(await at(SPEND[tier]));
      return { results };
    },
  ],
  play: async ({ canvasElement }) => {
    const panels = [...canvasElement.querySelectorAll('[data-slot="spend-panel"]')];
    await expect(panels).toHaveLength(TIERS.length);
    for (const [i, tier] of TIERS.entries()) {
      const track = slot(panels[i], 'spend-track');
      const { left } = box(track);
      const drawn = [...track.querySelectorAll('img')].map((img) => box(img.parentElement!).left - left);
      for (const [m, x] of medals.entries()) await expect(Math.abs(drawn[m] - x)).toBeLessThanOrEqual(2);
      const bar = slot(track, 'spend-fill');
      await expect(Math.abs(box(bar).width - filled[tier])).toBeLessThanOrEqual(2);
      await expect(getComputedStyle(bar).backgroundColor).toBe('rgb(153, 126, 79)');
      // The phone's dot stays on the track, behind the last medal at its end.
      const dot = box(slot(track, 'spend-dot'));
      await expect(dot.right).toBeLessThanOrEqual(box(track).right);
      // The names up to the holder's tier are black, the rest grey; no two touch.
      const names = [...track.querySelectorAll('p')];
      await expect(names.map((p) => getComputedStyle(p).color)).toEqual(TIERS.map((_, n) => (n <= i ? 'rgb(26, 26, 26)' : 'rgb(153, 153, 153)')));
      for (const n of [1, 2, 3]) await expect(box(names[n]).left).toBeGreaterThan(box(names[n - 1]).right);
    }
  },
});
/** @summary Use to compare the panel of each tier at 1440, the third as drawn: the bar's end moves with the mock's `progress`. */
export const EveryTierDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  ...everyTier([0, 78, 300, 600], { thuong: 56.9, vilenser: 135.9, 'vip-vilenser': 395, 'svip-vilenser': 632 }),
};
/** @summary Use to compare the panel of each tier on a phone, where a dot marks the bar's end. */
export const EveryTierMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  ...everyTier([0, 78, 162, 277], { thuong: 62.8, vilenser: 109.6, 'vip-vilenser': 206.8, 'svip-vilenser': 293 }),
};

const noOrder: Story = {
  loaders: [async () => ({ results: [await at(0)] })],
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getByText('0₫', { ignore: '[aria-hidden] *' })).toBeVisible();
    await expect(canvas.getByText(/^Còn 1\.500\.000₫ nữa để lên Vilenser — /)).toBeVisible();
    // Nothing of the bar or its dot shows: they end behind the first medal.
    const medal = box(canvasElement.querySelector('[data-slot="spend-track"] img')!.parentElement!);
    // The desktop draws no dot.
    for (const part of ['spend-fill', 'spend-dot'].map((name) => slot(canvasElement, name)).filter((el) => el.checkVisibility())) {
      const { left, right } = box(part);
      await expect(left).toBeGreaterThanOrEqual(medal.left - 0.5);
      await expect(right).toBeLessThanOrEqual(medal.right);
    }
  },
};
/** @summary Use for a phone with no delivered order at 1440: Thường at 0₫, the bar empty, not an error. */
export const NoDeliveredOrderDesktop: Story = { globals: { viewport: { value: 'desktop' } }, ...noOrder };
/** @summary Use for a phone with no delivered order on a phone. */
export const NoDeliveredOrderMobile: Story = { globals: { viewport: { value: 'mobile' } }, ...noOrder };
