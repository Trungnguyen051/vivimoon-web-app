import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FilterToggle } from './filter-toggle';

/** Mirrors the kit's filter toggle frame (#275): Shown, then Hidden. */
const meta = { title: 'UI/FilterToggle', component: FilterToggle } satisfies Meta<typeof FilterToggle>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="flex items-center gap-6 bg-neutral-6 p-6">
      <FilterToggle>Ẩn bộ lọc</FilterToggle>
      <FilterToggle shown={false}>Hiện bộ lọc</FilterToggle>
    </div>
  ),
};
