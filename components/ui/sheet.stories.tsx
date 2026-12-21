import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Button } from './button';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from './sheet';

/**
 * Bottom sheet values (#276) from the Finalize UI Mobile frames 1127:2342, 1135:9691 and
 * 1140:12327 (r20 top corners, 36x4 grabber, Title/20 header, X 24). Rendered open.
 */
const meta = {
  title: 'Kit/Sheet',
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, layout: 'fullscreen' },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * The open bottom sheet with a header and a primary action, as the Finalize UI OTP frame draws it.
 * Copy it for any confirmation that interrupts a mobile flow.
 *
 * @summary Open bottom sheet with title, description and action.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="h-[600px] bg-white">
      <Sheet open>
        <SheetContent side="bottom" closeLabel="Close">
          <SheetHeader className="pb-1">
            <SheetTitle>Xác thực OTP</SheetTitle>
            <SheetDescription>Vui lòng nhập mã OTP được gửi về ZALO/ Số điện thoại 0938123123</SheetDescription>
          </SheetHeader>
          <div className="px-4 pb-8">
            <Button className="w-full">Xác nhận</Button>
          </div>
        </SheetContent>
      </Sheet>
    </div>
  ),
};
