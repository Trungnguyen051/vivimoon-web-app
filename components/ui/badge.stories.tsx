import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Badge } from './badge';

const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D5); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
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
