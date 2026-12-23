import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { TitleBar } from './title-bar';

/**
 * The phone's title bar, the kit's "Mobile/ Page header" (`1348:1282`). The account pages use it through `AccountTitle`, whose
 * stories are `Account/AccountFrame`.
 */
const meta = {
  title: 'Layout/TitleBar',
  component: TitleBar,
  args: { children: 'Đổi trả & bảo hành' },
  /** `-m-6` undoes the preview's padding: the bar is as wide as the screen. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
} satisfies Meta<typeof TitleBar>;
export default meta;
type Story = StoryObj<typeof meta>;

/** @summary Use where the bar's title is the page's only one: it is the H1. */
export const Alone: Story = {
  globals: { viewport: { value: 'mobile' } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1 })).toHaveStyle({ height: '55px', borderBottomColor: 'rgb(229, 229, 229)', backgroundColor: 'rgb(255, 255, 255)' });
  },
};

const aboveTitle = (viewport: 'desktop' | 'mobile'): Story => ({
  globals: { viewport: { value: viewport } },
  args: { as: 'p', 'aria-hidden': true, className: 'lg:hidden' },
  render: (args) => (
    <>
      <TitleBar {...args} />
      <h1 className="px-4 pt-6 text-title-28 text-neutral-1 lg:px-10 lg:text-title-48">{args.children}</h1>
    </>
  ),
  play: async ({ canvas, canvasElement }) => {
    await expect(canvas.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    const bar = canvasElement.querySelector('[data-slot="title-bar"]');
    if (viewport === 'mobile') await expect(bar).toBeVisible();
    else await expect(bar).not.toBeVisible();
  },
});

/** @summary Use where the page draws its title again under the bar, as a Policy page does (1358:28125): the bar is not a heading and is not read twice. */
export const AboveTitleMobile: Story = aboveTitle('mobile');

/** @summary Use to check the same page on desktop, where no bar is drawn. */
export const AboveTitleDesktop: Story = aboveTitle('desktop');
