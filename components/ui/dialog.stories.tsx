import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from './button';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from './dialog';

/**
 * Pop-up values (#276) are derived from the Finalize UI screens, not the kit (its Overlays
 * section is empty): 1219:25983 (auth pop-up, 560 / p40 / r24), 1301:33271 (confirm pop-up),
 * 1424:103588 (mobile pop-up, 343 / p24). Rendered open so the screenshot is deterministic.
 */
const meta = {
  title: 'Kit/Dialog',
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, layout: 'fullscreen' },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Use for a confirm pop-up that asks for a decision: title, description and two buttons, rendered open.
 *
 * @summary Open confirm dialog with outline and red buttons.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="h-[700px] bg-white">
      <Dialog open>
        <DialogContent closeLabel="Close">
          <DialogHeader>
            <DialogTitle>Huỷ đơn hàng?</DialogTitle>
            <DialogDescription>Vui lòng cho Vivimoon biết lý do bạn muốn huỷ đơn.</DialogDescription>
          </DialogHeader>
          <div className="flex gap-3">
            <Button variant="outline" className="flex-1">
              Bỏ qua
            </Button>
            <Button tone="red" className="flex-1">
              Huỷ đơn hàng
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  ),
};
