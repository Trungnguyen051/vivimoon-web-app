import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { FilterChip } from './filter-chip';

const meta = { title: 'UI/FilterChip', component: FilterChip } satisfies Meta<typeof FilterChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use for one applied filter at the desktop size (16px); mirrors the kit's removable Filter chip frame (#275).
 *
 * @summary Removable filter chip on desktop.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <FilterChip aria-label="Bỏ lọc Filter">Filter</FilterChip>
    </div>
  ),
};
/**
 * Use for one applied filter at the mobile size (12px).
 *
 * @summary Removable filter chip on mobile.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="bg-neutral-6 p-6">
      <FilterChip aria-label="Bỏ lọc Filter">Filter</FilterChip>
    </div>
  ),
};
