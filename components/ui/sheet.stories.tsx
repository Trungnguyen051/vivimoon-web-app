import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, waitFor } from 'storybook/test';
import { Sheet, SheetContent, SheetTitle } from './sheet';

/** A side panel over the dimmed page. The site's own are the phone menu (`Layout/MobileNav`) and the Account Menu (`1250:42420`), each with its story. */
const meta = {
  title: 'Kit/Sheet',
  component: Sheet,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Sheet>;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Copy it for a menu or details beside the page. A phone's bottom sheet is `Drawer`.
 *
 * @summary Open side panel with a title and its X.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="h-[600px] bg-white">
      <Sheet open>
        <SheetContent closeLabel="Close" className="p-4">
          <SheetTitle>Menu</SheetTitle>
          <p>What the panel holds.</p>
        </SheetContent>
      </Sheet>
    </div>
  ),
  play: async () => {
    await waitFor(() => expect(screen.getByRole('dialog', { name: 'Menu' })).toBeVisible());
  },
};
