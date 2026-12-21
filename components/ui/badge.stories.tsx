import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Badge } from './badge';

const meta = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (#398 design-violations D1, D2); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  title: 'UI/Badge', component: Badge } satisfies Meta<typeof Badge>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to choose a badge variant; every variant is shown with its name as the label.
 *
 * @summary All six badge variants.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex flex-wrap gap-4 bg-neutral-6 p-6">
      {(['default', 'secondary', 'destructive', 'outline', 'ghost', 'link'] as const).map((variant) => (
        <Badge key={variant} variant={variant}>
          {variant}
        </Badge>
      ))}
    </div>
  ),
};
