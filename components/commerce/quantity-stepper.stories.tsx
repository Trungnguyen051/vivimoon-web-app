import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { QuantityStepper } from './quantity-stepper';

/**
 * Mirrors the kit's Stepper frame (#274). Its Big/Small property is the `lg` breakpoint, not a
 * prop: Desktop (1440) shows Big (48 tall), Mobile (375) shows Small (28 tall).
 */
const props = { value: 1, onChange: () => {}, decreaseLabel: 'Giảm', increaseLabel: 'Tăng' };

function Sheet({ width }: { width: number }) {
  return (
    <div data-screenshot-width={width} className="flex bg-neutral-6 p-6">
      <QuantityStepper {...props} />
    </div>
  );
}

const meta = { title: 'Commerce/QuantityStepper', component: QuantityStepper, args: props } satisfies Meta<typeof QuantityStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = { render: () => <Sheet width={1440} /> };
export const Mobile: Story = { render: () => <Sheet width={375} /> };
