import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { OrderLookupForm } from './order-lookup-form';

const dict = getDictionary('vi').tracking;

/**
 * Order Lookup's form on its own, as the tracking page's hero holds it (`1329:70183`, phone `2301:66522`).
 *
 * @summary The order lookup form at 1440 and 375, empty and with a typed code.
 */
const meta = {
  title: 'Commerce/OrderLookupForm',
  component: OrderLookupForm,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2, D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  args: { locale: 'vi', dict },
  render: (args) => (
    <div className="max-w-[394px]">
      <OrderLookupForm {...args} />
    </div>
  ),
} satisfies Meta<typeof OrderLookupForm>;

export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use for the desktop words: the long button "Tra cứu đơn hàng" and the 24px info icon on the helper. */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.submitDesktop })).toBeVisible();
    const field = canvas.getByRole('textbox', { name: dict.code });
    await expect(field).toHaveAccessibleDescription(dict.helper);
    await expect(field).toHaveAttribute('placeholder', dict.placeholder);
    await expect(getComputedStyle(canvas.getByRole('button')).backgroundColor).toBe('rgb(153, 126, 79)');
  },
};

/** @summary Use for the phone words: the short button "Tra cứu" and the 16px shield icon on the helper. */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: dict.submit })).toBeVisible();
    await expect(canvas.getByText(dict.helper)).toBeVisible();
  },
};

/** @summary Use when the address carries `?code=`: the code stays in the field. */
export const TypedCode: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { defaultCode: '#VV001234' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('textbox', { name: dict.code })).toHaveValue('#VV001234');
  },
};
