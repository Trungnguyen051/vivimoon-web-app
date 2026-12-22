import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, waitFor } from 'storybook/test';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { SearchField } from './search-field';

const dict = getDictionary('vi').search.field;

/** The address each Enter opens. */
const opened = fn();
/** Runs after the field's own handler, and keeps the browser from leaving the story for the results page. */
function onSubmit(e: SubmitEvent) {
  const form = e.target as HTMLFormElement;
  const words = [...new FormData(form)].map(([name, value]) => [name, String(value)]);
  if (!e.defaultPrevented) opened(form.method, form.getAttribute('action'), words);
  e.preventDefault();
}

/** The kit's Search field in its states (`1333:1323`): 56 tall on desktop (`1336:33288`), 48 on a phone (`1351:23953`). */
const meta = {
  title: 'Search/SearchField',
  component: SearchField,
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D3); remove it once fixed.
  parameters: { a11y: { test: 'todo' } },
  args: { action: '/vi/search', dict },
  beforeEach: () => {
    opened.mockClear();
    window.addEventListener('submit', onSubmit);
    return () => window.removeEventListener('submit', onSubmit);
  },
} satisfies Meta<typeof SearchField>;
export default meta;
type Story = StoryObj<typeof meta>;

const desktop = { globals: { viewport: { value: 'desktop' } }, decorators: [(Story) => <div className="w-180"><Story /></div>] } satisfies Partial<Story>;
const mobile = { globals: { viewport: { value: 'mobile' } }, decorators: [(Story) => <div className="-mx-2 w-[343px]"><Story /></div>] } satisfies Partial<Story>;

/** The pill's border, once its colour change has run. */
const borderIs = (form: HTMLElement, borderTopColor: string) => waitFor(() => expect(form).toHaveStyle({ borderTopColor }));

const empty: Story['play'] = async ({ canvas }) => {
  await borderIs(canvas.getByRole('search'), 'rgb(204, 204, 204)');
  await expect(canvas.queryByRole('button')).not.toBeInTheDocument();
};
const filled: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('searchbox')).toHaveValue('gray');
  await borderIs(canvas.getByRole('search'), 'rgb(26, 26, 26)');
  await expect(canvas.getByRole('button', { name: dict.clear })).toHaveStyle({ backgroundColor: 'rgb(245, 245, 245)' });
};

/**
 * Before anything is typed: the placeholder says what can be searched for, and there is no ×.
 * @summary The empty field on desktop.
 */
export const EmptyDesktop: Story = { ...desktop, play: empty };
/** @summary The empty field on a phone. */
export const EmptyMobile: Story = { ...mobile, play: empty };
/**
 * Above the results it starts with the words searched for, ready to edit.
 * @summary The field holding words, on desktop.
 */
export const FilledDesktop: Story = { ...desktop, args: { defaultValue: 'gray' }, play: filled };
/** @summary The field holding words, on a phone. */
export const FilledMobile: Story = { ...mobile, args: { defaultValue: 'gray' }, play: filled };

/**
 * The × empties the field and leaves the cursor in it, so the shopper types the next words at once. Enter on the
 * empty field goes nowhere.
 * @summary The field just emptied with its ×, still focused.
 */
export const Cleared: Story = {
  ...FilledDesktop,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.clear }));
    const input = canvas.getByRole('searchbox');
    await expect(input).toHaveValue('');
    await expect(input).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await userEvent.type(input, '   {Enter}');
    await expect(opened).not.toHaveBeenCalled();
    await userEvent.clear(input);
    await borderIs(canvas.getByRole('search'), 'rgb(26, 26, 26)');
  },
};

/**
 * Enter opens the results page for the typed words, on "Tất cả".
 * @summary New words sent with Enter.
 */
export const Searched: Story = {
  ...FilledDesktop,
  play: async ({ canvas, userEvent }) => {
    const input = canvas.getByRole('searchbox');
    await userEvent.clear(input);
    await userEvent.type(input, 'đeo lens{Enter}');
    await expect(opened).toHaveBeenCalledTimes(1);
    await expect(opened).toHaveBeenCalledWith('get', '/vi/search', [['q', 'đeo lens']]);
  },
};
