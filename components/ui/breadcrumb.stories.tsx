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

const meta = {
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  title: 'UI/Breadcrumb', component: Breadcrumb } satisfies Meta<typeof Breadcrumb>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use for a deep page: a long trail of links ending in the current page, drawn at the desktop width.
 *
 * @summary Eight-step breadcrumb trail on desktop.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <div className="bg-white px-10 py-4">
      <Trail labels={Array(8).fill('Page')} />
    </div>
  ),
};

/**
 * Use for the mobile trail: two steps on the Neutral/06 background.
 *
 * @summary Two-step breadcrumb trail on mobile.
 */
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => (
    <div className="bg-neutral-6 px-4 py-3">
      <Trail labels={['Sản phẩm', 'Tất cả mẫu lens']} />
    </div>
  ),
};
