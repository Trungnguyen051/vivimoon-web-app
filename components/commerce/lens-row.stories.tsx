import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { mockSearch } from '@/lib/api/resources/search/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { formatPrice } from '@/lib/utils/format';
import { LensRow } from './lens-row';

const [lens] = (await mockSearch.getOpeningContent('vi')).lenses;

const [found] = (await mockSearch.getSuggestions({ q: 'gray', locale: 'vi' })).lenses;

/** The search panel's lens row (`1334:33301` and `1334:33700` on desktop, `1350:23685` and `1350:23744` on a phone): one drawing, as wide as its column. */
const meta = {
  title: 'Search/LensRow',
  component: LensRow,
  args: { lens, locale: 'vi', dict: getDictionary('vi') },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  play: async ({ canvas, args: { lens } }) => {
    const row = canvas.getByRole('link');
    await expect(row).toHaveAttribute('href', `/vi/product/${lens.slug}`);
    const { price, currency } = lens.cardPrice!;
    await expect(canvas.getByText(formatPrice(price, currency, 'vi'))).toHaveStyle({ color: 'rgb(153, 126, 79)' });
    await expect(canvas.getByText(/ · /)).toHaveStyle({ color: 'rgb(153, 153, 153)' });
  },
} satisfies Meta<typeof LensRow>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Two of these sit side by side under "Bán chạy".
 * @summary A best-selling lens in the desktop panel.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, decorators: [(Story) => <div className="w-89.5"><Story /></div>] };
/**
 * On a phone the rows are stacked, each as wide as the screen's column.
 * @summary A best-selling lens on a phone.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>] };

const coloured: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByText('Gray', { selector: 'mark' })).toHaveStyle({ color: 'rgb(153, 126, 79)', backgroundColor: 'rgba(0, 0, 0, 0)' });
  await expect(canvas.getByText(/^Savage/)).toHaveStyle({ color: 'rgb(26, 26, 26)' });
};
/**
 * As a suggestion: pass the typed words and each is coloured in the name.
 * @summary A lens suggested for "gray" in the desktop panel's column.
 */
export const FoundDesktop: Story = {
  ...Desktop, args: { lens: found, words: 'gray' }, play: coloured, decorators: [(Story) => <div className="w-118"><Story /></div>],
};
/**
 * The same suggestion on a phone.
 * @summary A lens suggested for "gray" on a phone.
 */
export const FoundMobile: Story = { ...Mobile, args: { lens: found, words: 'gray' }, play: coloured };
