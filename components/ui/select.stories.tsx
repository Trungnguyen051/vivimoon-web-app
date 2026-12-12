import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { cn } from '@/lib/utils/cn';
import { Select, SelectTrigger, SelectValue, selectItemClass, selectListClass } from './select';

/**
 * Mirrors the kit's Drop down frames (#275): the closed trigger, then the open list with its
 * first item picked. The list is drawn statically (the real one is a portal) so the shot is stable.
 */
function Frame({ width }: { width: 375 | 1440 }) {
  return (
    <div data-screenshot-width={width} className="flex items-start gap-6 bg-neutral-6 p-6">
      <Select defaultValue="default" items={{ default: 'Mặc định' }}>
        <SelectTrigger aria-label="Sắp xếp">
          <SelectValue />
        </SelectTrigger>
      </Select>
      <div role="listbox" aria-label="Sắp xếp" className={cn('flex w-36 flex-col gap-1 p-1', selectListClass)}>
        {['Mặc định', 'Giá tăng dần', 'Giá giảm dần', 'Mới nhất'].map((label, i) => (
          <div key={label} role="option" aria-selected={i === 0} data-selected={i === 0 ? '' : undefined} className={selectItemClass}>
            {label}
          </div>
        ))}
      </div>
      <div className={cn('flex h-24 gap-1 overflow-hidden p-1', selectListClass)}>
        <div className="flex w-12 flex-col gap-1">
          {['A', 'B', 'C', 'D', 'E'].map((label, i) => (
            <div key={label} data-selected={i === 0 ? '' : undefined} className={selectItemClass}>{label}</div>
          ))}
        </div>
        <div aria-hidden className="h-20 w-1.5 shrink-0 rounded-full bg-neutral-5" />
      </div>
    </div>
  );
}

const meta = { title: 'UI/Select', component: Select } satisfies Meta<typeof Select>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = { render: () => <Frame width={1440} /> };
export const Mobile: Story = { render: () => <Frame width={375} /> };