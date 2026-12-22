import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from './collapsible';

const meta = { title: 'Kit/Collapsible', component: Collapsible } satisfies Meta<typeof Collapsible>;

export default meta;
type Story = StoryObj<typeof meta>;

const opened = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  render: () => (
    <Collapsible className="flex flex-col items-start gap-2 text-body-14 text-neutral-1">
      <CollapsibleTrigger className="text-neutral-2 focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none">
        Xem thêm 1 sản phẩm
      </CollapsibleTrigger>
      <CollapsibleContent>Kính 3</CollapsibleContent>
    </Collapsible>
  ),
  play: async ({ canvas, userEvent }) => {
    const trigger = canvas.getByRole('button');
    await expect(trigger).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(trigger);
    await expect(trigger).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText('Kính 3')).toHaveAttribute('id', trigger.getAttribute('aria-controls'));
    // No frame draws a focus ring: let go before the shot.
    trigger.blur();
  },
});

/**
 * Use to check that the button announces itself open and names what it shows, at desktop width.
 *
 * @summary The collapsible opened at 1440.
 */
export const Desktop = opened('desktop');
/**
 * Use to check the same at phone width.
 *
 * @summary The collapsible opened at 375.
 */
export const Mobile = opened('mobile');
