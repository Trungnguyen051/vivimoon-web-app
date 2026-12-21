import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Tabs, TabsList, TabsTrigger } from './tabs';

/** Mirrors the kit's Account tab frame: Active then Default, Desktop then Mobile. */
function Pair() {
  return (
    <Tabs defaultValue="all">
      <TabsList>
        <TabsTrigger value="all">Tất cả</TabsTrigger>
        <TabsTrigger value="other">Tất cả</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

/** The segmented look: the product list's view tabs, a filled chip on a grey tray (1095:12358, 1125:314). */
function Segmented() {
  return (
    <Tabs defaultValue="closeUp">
      <TabsList variant="segmented" aria-label="Kiểu ảnh" className="w-full lg:w-fit">
        <TabsTrigger value="closeUp">Cận mắt</TabsTrigger>
        <TabsTrigger value="eye">Lens</TabsTrigger>
        <TabsTrigger value="face">Ảnh mẫu</TabsTrigger>
      </TabsList>
    </Tabs>
  );
}

const meta = { title: 'UI/Tabs', component: Tabs } satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The kit's pair: the active tab with its underline, then an inactive one, at desktop width.
 *
 * @summary Active and default tab at desktop width.
 */
export const Desktop: Story = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  globals: { viewport: { value: 'desktop' } },
  render: () => <div className="bg-white p-6"><Pair /></div>,
};
/**
 * Use to check the mobile look of the tabs: the smaller type and thinner underline.
 *
 * @summary Active and default tab at mobile width.
 */
export const Mobile: Story = {
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  globals: { viewport: { value: 'mobile' } },
  render: () => <div className="bg-white p-6"><Pair /></div>,
};
/**
 * Use for a few views of the same list side by side, as the product list's picture tabs: the
 * chosen tab is filled Neutral/01 on a Neutral/06 tray.
 *
 * @summary The segmented tabs at desktop width, 140px each.
 */
export const SegmentedDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => <div className="bg-white p-6"><Segmented /></div>,
};
/**
 * @summary Check on a phone that the three segmented tabs share the full width and their labels still fit.
 */
export const SegmentedMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => <div className="bg-white p-6"><Segmented /></div>,
};
