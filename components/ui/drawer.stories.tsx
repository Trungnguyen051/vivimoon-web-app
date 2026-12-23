import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Button } from './button';
import { Drawer, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from './drawer';
import { swipeCloses } from './drawer-play';

/**
 * A phone's bottom sheet (#276, #453): 20px top corners, a 36 by 4 handle, a Title/20 header and a 24px X, from the Finalize UI
 * Mobile frames `1129:4497` and `1135:9691`.
 */
const meta = {
  title: 'Kit/Drawer',
  component: Drawer,
  parameters: { layout: 'fullscreen' },
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="h-[600px] bg-white p-4">
      <Drawer>
        <DrawerTrigger render={<Button variant="outline" tone="black" />}>Open</DrawerTrigger>
        <DrawerContent closeLabel="Close">
          <DrawerHeader><DrawerTitle>Delivery</DrawerTitle></DrawerHeader>
          <p className="px-4 pb-4 text-neutral-2">In 2 to 4 days, at your door.</p>
          <div className="px-4 pb-8"><Button tone="black" className="w-full">Choose</Button></div>
        </DrawerContent>
      </Drawer>
    </div>
  ),
} satisfies Meta<typeof Drawer>;
export default meta;

type Story = StoryObj<typeof meta>;

const open: NonNullable<Story['play']> = async ({ canvas, userEvent }) => {
  await userEvent.click(canvas.getByRole('button', { name: 'Open' }));
  const sheet = await screen.findByRole('dialog', { name: 'Delivery' });
  await waitFor(() => expect(sheet).toContainElement(document.activeElement as HTMLElement));
  await waitFor(() => expect(sheet).toBeVisible());
};

/**
 * Copy it for anything a phone shopper opens over the page and goes back from: details, a short form, a choice.
 *
 * @summary An open bottom sheet with a header and an action.
 */
export const Mobile: Story = { play: open };

/**
 * Every way out ends the same: the handle's swipe, the X, Esc and a tap outside close it, and focus goes back to what opened it.
 *
 * @summary Closed by a swipe down, the X, Esc or a tap outside.
 */
export const ClosesMobile: Story = {
  play: async (context) => {
    const { canvas, userEvent } = context;
    const outside = () => userEvent.click(document.querySelector('[data-slot="drawer-overlay"]')!);
    for (const close of [
      () => swipeCloses(screen.getByRole('dialog'), screen.getByRole('heading', { name: 'Delivery' })),
      () => userEvent.click(screen.getByRole('button', { name: 'Close' })),
      () => userEvent.keyboard('{Escape}'),
      outside,
    ]) {
      await open(context);
      await close();
      await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
      await waitFor(() => expect(canvas.getByRole('button', { name: 'Open' })).toHaveFocus());
    }
    (document.activeElement as HTMLElement).blur();
  },
};
