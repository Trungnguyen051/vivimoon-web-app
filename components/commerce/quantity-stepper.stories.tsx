import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QuantityStepper } from './quantity-stepper';

/**
 * Mirrors the kit's Stepper frame (#274). Its Big/Small property is the `lg` breakpoint, not a
 * prop: Desktop (1440) shows Big (48 tall), Mobile (375) shows Small (28 tall).
 */
const props = { value: 1, onChange: () => {}, decreaseLabel: 'Giảm', increaseLabel: 'Tăng' };

function Sheet() {
  return (
    <div className="flex bg-neutral-6 p-6">
      <QuantityStepper {...props} />
    </div>
  );
}

const meta = { title: 'Commerce/QuantityStepper', component: QuantityStepper, args: props } satisfies Meta<typeof QuantityStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to check the Big stepper (48 tall), which the `lg` breakpoint selects at 1440.
 *
 * @summary The Big stepper at the desktop width.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Sheet /> };
/**
 * Use to check the Small stepper (28 tall), which applies below `lg`, at 375.
 *
 * @summary The Small stepper at the mobile width.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Sheet /> };
