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

const meta = { title: 'UI/Tabs', component: Tabs } satisfies Meta<typeof Tabs>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => <div className="bg-white p-6"><Pair /></div>,
};
export const Mobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => <div className="bg-white p-6"><Pair /></div>,
};
