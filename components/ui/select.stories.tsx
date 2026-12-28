import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { cn } from '@/lib/utils/cn';
import { Select, SelectTrigger, SelectValue, selectItemClass, selectListClass } from './select';

/**
 * Mirrors the kit's Drop down frames (#275): the closed triggers (underline sort, boxed field), then the open list with its
 * first item picked. The list is drawn statically (the real one is a portal) so the shot is stable.
 */
function Frame() {
  return (
    <div className="flex items-start gap-6 bg-neutral-6 p-6 max-[374px]:flex-wrap">
      <div className="flex flex-col gap-4">
        {/* Sort control: the underline look. */}
        <Select defaultValue="default" items={{ default: 'Mặc định' }}>
          <SelectTrigger variant="underline" aria-label="Sắp xếp">
            <SelectValue />
          </SelectTrigger>
        </Select>
        {/* Form and cart-line dropdowns: the boxed field look, default and small. */}
        <Select defaultValue="hn" items={{ hn: 'Hà Nội' }}>
          <SelectTrigger aria-label="Tỉnh / Thành phố" className="w-48">
            <SelectValue />
          </SelectTrigger>
        </Select>
        <Select defaultValue="pair" items={{ pair: 'Mua theo đôi' }}>
          <SelectTrigger size="sm" aria-label="Mua theo" className="w-36">
            <SelectValue />
          </SelectTrigger>
        </Select>
      </div>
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

/**
 * The closed triggers (underline sort, boxed field in two sizes) and the open list drawn
 * statically, at desktop width. Use it to check the look of the trigger and the items.
 *
 * @summary Select triggers and open list at desktop width.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Frame /> };
/**
 * The same frame at mobile width, where the type is 14px rather than 16px.
 *
 * @summary Select triggers and open list at mobile width.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Frame /> };
