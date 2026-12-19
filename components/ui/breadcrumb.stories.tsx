import * as React from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from './breadcrumb';

/** Mirrors the kit's Breadcrumb frame: eight "Page" items on white (Desktop), two on Neutral/06 (Mobile). */
function Trail({ labels }: { labels: string[] }) {
  return (
    <Breadcrumb>
      <BreadcrumbList>
        {labels.map((label, i) =>
          i < labels.length - 1 ? (
            <React.Fragment key={i}>
              <BreadcrumbItem>
                <BreadcrumbLink href="#">{label}</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
            </React.Fragment>
          ) : (
            <BreadcrumbItem key={i}>
              <BreadcrumbPage>{label}</BreadcrumbPage>
            </BreadcrumbItem>
          )
        )}
      </BreadcrumbList>
    </Breadcrumb>
  );
}

const meta = { title: 'UI/Breadcrumb', component: Breadcrumb } satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-white px-10 py-4">
      <Trail labels={Array(8).fill('Page')} />
    </div>
  ),
};

export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="bg-neutral-6 px-4 py-3">
      <Trail labels={['Sản phẩm', 'Tất cả mẫu lens']} />
    </div>
  ),
};
