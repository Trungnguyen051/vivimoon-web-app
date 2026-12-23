import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { readingThemeSchema } from '@/lib/api/schemas/editorial';
import { articleListHref } from '@/lib/editorial/list-url';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ReadingThemeChips } from './reading-theme-chips';

const t = getDictionary('vi').articles;

/** The chips under the search box of a phone's Knowledge list (`1141:12543`). No desktop story: desktop draws none. */
const meta = {
  title: 'Knowledge/ReadingThemeChips',
  component: ReadingThemeChips,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  globals: { viewport: { value: 'mobile' } },
  /** The preview's 24px padding less 8: a phone's 16px gutter, which the row runs through to the screen's edge. */
  decorators: [(Story) => <div className="-mx-2 overflow-x-clip"><Story /></div>],
  args: {
    label: t.filterLabel,
    chips: [
      { id: 'all', label: t.allThemes, href: articleListHref('vi', {}), active: true },
      ...readingThemeSchema.options.map((id) => ({ id, label: t.readingThemes[id], href: articleListHref('vi', { theme: id }), active: false })),
    ],
  },
} satisfies Meta<typeof ReadingThemeChips>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Before a shopper picks a subject: "Tất cả" is the gold one, and the row runs off the screen's edge to say there is more.
 * @summary "Tất cả" and the six Reading Themes in a row that scrolls sideways.
 */
export const Mobile: Story = {
  play: async ({ canvas }) => {
    const chips = canvas.getAllByRole('link');
    await expect(chips).toHaveLength(1 + readingThemeSchema.options.length);
    for (const chip of chips) await expect(chip).toHaveStyle({ height: '36px', fontSize: '14px' });
    await expect(chips[0]).toHaveStyle({ color: 'rgb(255, 255, 255)', backgroundColor: 'rgb(153, 126, 79)' });
    await expect(chips[1]).toHaveStyle({ color: 'rgb(26, 26, 26)', backgroundColor: 'rgb(255, 255, 255)', borderTopColor: 'rgb(229, 229, 229)' });
    const row = canvas.getByRole('list');
    await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
  },
};
