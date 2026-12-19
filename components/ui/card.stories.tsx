import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from './card';

const meta = { title: 'UI/Card', component: Card } satisfies Meta<typeof Card>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use to choose between the default and the `sm` size; both carry a header, content and footer.
 *
 * @summary Default and small cards with header, content and footer.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex items-start gap-6 bg-neutral-6 p-6">
      {(['default', 'sm'] as const).map((size) => (
        <Card key={size} size={size} className="w-72">
          <CardHeader>
            <CardTitle>Card title</CardTitle>
            <CardDescription>Size {size}</CardDescription>
          </CardHeader>
          <CardContent>Card content.</CardContent>
          <CardFooter>Card footer</CardFooter>
        </Card>
      ))}
    </div>
  ),
};
