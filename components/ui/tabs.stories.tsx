import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { TabLink, TabLinks } from './tabs';

/** Mirrors the kit's Account tab frame: Active then Default, Desktop then Mobile. */
function Pair() {
  return (
    <TabLinks aria-label="Đơn hàng">
      <TabLink href="#all" current>Tất cả</TabLink>
      <TabLink href="#other" current={false}>Tất cả</TabLink>
    </TabLinks>
  );
}

/**
 * `TabLinks` with a `TabLink` per page: an underline marks the page the shopper is on. To switch a view in place use `ToggleGroup`.
 *
 * @summary Links between a section's pages, the current one underlined.
 */
const meta = { title: 'UI/TabLinks', component: TabLinks } satisfies Meta<typeof TabLinks>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The kit's pair: the current page with its underline, then another one, at desktop width.
 * Use it to move between the pages of one section, as the account's order and voucher filters.
 *
 * @summary Current and other link at desktop width.
 */
export const Desktop: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'desktop' } },
  render: () => <div className="bg-white p-6"><Pair /></div>,
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('navigation', { name: 'Đơn hàng' })).toBeVisible();
    await expect(canvas.getByRole('link', { current: 'page' })).toHaveAttribute('href', '#all');
    await expect(canvas.queryByRole('tab')).not.toBeInTheDocument();
  },
};
/**
 * The same pair on a phone: use to check the smaller type and thinner underline.
 *
 * @summary Current and other link at mobile width.
 */
export const Mobile: Story = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  render: () => <div className="bg-white p-6"><Pair /></div>,
};
