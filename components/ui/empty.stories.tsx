import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Inbox01 } from '@untitledui/icons';
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from './empty';

const meta = { title: 'UI/Empty', component: Empty } satisfies Meta<typeof Empty>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use when a list or page has no content yet: an icon, a title, a description and a next step.
 *
 * @summary Empty state with icon, title, description and content.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <Inbox01 />
          </EmptyMedia>
          <EmptyTitle>Nothing here yet</EmptyTitle>
          <EmptyDescription>Items you add will show up in this space.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>Empty content</EmptyContent>
      </Empty>
    </div>
  ),
};
