import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { OrderStatusPill } from './order-status-pill';

const dict = getDictionary('vi');
const STATUSES = [...new Set(Object.values(DISPLAY_STATUS))];

/**
 * The status pill of an order, one colour per display status: grey, black, green and red tints. Frames `1295:28284` (desktop, 14/20 type)
 * and `1355:25320` (mobile, 12/16).
 */
const meta = {
  title: 'Commerce/OrderStatusPill',
  component: OrderStatusPill,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D5, red text on its tint, and D9, green text on its tint); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  render: () => (
    <div className="flex flex-wrap gap-2 bg-white p-4">
      {STATUSES.map((s) => <OrderStatusPill key={s} status={s} label={dict.orders.display[s]} />)}
    </div>
  ),
} satisfies Meta<typeof OrderStatusPill>;

export default meta;
type Story = StoryObj<typeof meta>;

const all = async ({ canvas }: { canvas: { getByText: (text: string) => HTMLElement } }) => {
  for (const s of STATUSES) await expect(canvas.getByText(dict.orders.display[s])).toBeVisible();
};

/** @summary Use to check the six pills at 1440: pending and packing grey, shipping black, delivered green, cancelled red, returned grey. */
export const Desktop: Story = { args: { status: 'pending', label: '' }, globals: { viewport: { value: 'desktop' } }, play: all };

/** @summary Use to check the same six pills on a phone, in the smaller type. */
export const Mobile: Story = { args: { status: 'pending', label: '' }, globals: { viewport: { value: 'mobile' } }, play: all };
