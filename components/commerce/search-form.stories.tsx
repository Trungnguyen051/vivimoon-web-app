import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { articleListPath } from '@/lib/editorial/list-url';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SearchForm } from './search-form';

const t = getDictionary('vi').articles;

/** The search box of a phone's Knowledge list (`1141:12539`). No desktop story: desktop draws none. */
const meta = {
  title: 'Knowledge/SearchForm',
  component: SearchForm,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  globals: { viewport: { value: 'mobile' } },
  /** The width a phone's 16px gutters leave. */
  decorators: [(Story) => <div className="-mx-2 w-[343px] max-w-[calc(100vw-2rem)]"><Story /></div>],
  args: { action: articleListPath('vi'), label: t.searchLabel, placeholder: t.searchPlaceholder },
} satisfies Meta<typeof SearchForm>;
export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Before a search: the grey placeholder says what it finds.
 * @summary The empty search box.
 */
export const Mobile: Story = {
  play: async ({ canvas }) => {
    const box = canvas.getByRole('searchbox', { name: t.searchLabel });
    await expect(box).toHaveStyle({ fontSize: '14px', borderTopWidth: '0px' });
    await expect(box.closest('form')).toHaveStyle({ height: '44px', borderTopColor: 'rgb(229, 229, 229)' });
    await expect(box.closest('form')!.querySelector('svg')).toHaveStyle({ width: '18px', height: '18px', color: 'rgb(153, 153, 153)' });
  },
};
/**
 * On the page a search opened: the box still holds its words, so they can be changed.
 * @summary The search box with the words searched for.
 */
export const FilledMobile: Story = {
  args: { defaultValue: 'đeo lens' },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('searchbox', { name: t.searchLabel })).toHaveValue('đeo lens');
  },
};
