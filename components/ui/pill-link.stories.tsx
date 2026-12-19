import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { PillLink } from './pill-link';

const meta = { title: 'UI/PillLink', component: PillLink } satisfies Meta<typeof PillLink>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  args: { href: '#' },
  render: () => (
    <div className="flex gap-6 bg-neutral-6 p-6">
      <PillLink href="#">Dark pill</PillLink>
      <PillLink href="#" variant="light">
        Light pill
      </PillLink>
    </div>
  ),
};
