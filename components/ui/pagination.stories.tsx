import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from './pagination';

/** Mirrors the kit's Pagination frame: 1 current, 2 3 … 12 13 14, previous greyed out. */
function Row() {
  return (
    <Pagination>
      <PaginationContent>
        <PaginationItem><PaginationPrevious href="#" disabled /></PaginationItem>
        <PaginationItem><PaginationLink href="#" isActive>1</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#">2</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#">3</PaginationLink></PaginationItem>
        <PaginationItem><PaginationEllipsis /></PaginationItem>
        <PaginationItem><PaginationLink href="#">12</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#">13</PaginationLink></PaginationItem>
        <PaginationItem><PaginationLink href="#">14</PaginationLink></PaginationItem>
        <PaginationItem><PaginationNext href="#" /></PaginationItem>
      </PaginationContent>
    </Pagination>
  );
}

const meta = { title: 'UI/Pagination', component: Pagination } satisfies Meta<typeof Pagination>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-neutral-6 p-6"><Row /></div>
  ),
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="bg-neutral-6 p-4"><Row /></div>
  ),
};
