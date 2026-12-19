import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FilterChip } from './filter-chip';

/** Mirrors the kit's removable Filter chip frame (#275). */
const meta = { title: 'UI/FilterChip', component: FilterChip } satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <FilterChip aria-label="Bỏ lọc Filter">Filter</FilterChip>
    </div>
  ),
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <FilterChip aria-label="Bỏ lọc Filter">Filter</FilterChip>
    </div>
  ),
};
