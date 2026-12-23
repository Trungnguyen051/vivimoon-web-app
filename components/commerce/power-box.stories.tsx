import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fn, screen } from 'storybook/test';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { PowerBox } from './power-box';

const dict = getDictionary('vi');
const { powers } = (await mockCatalog.getListing())!;

/**
 * "Độ cận của bạn" fed by the mock Listing read's powers. Pinned, as the desktop column
 * (`1095:21535`, 296px) and the top of the mobile sheet (`1253:44778`, 343px) draw it; with an X,
 * as the mobile page draws it (`1253:56250`).
 */
const meta = {
  title: 'Commerce/PowerBox',
  component: PowerBox,
  args: { dict, powers, rx: { left: 0, right: 0 }, onPick: fn() },
  parameters: { layout: 'padded' },
} satisfies Meta<typeof PowerBox>;
export default meta;

type Story = StoryObj<typeof meta>;

/** The column's width on desktop; the sheet's full width on a phone. */
const desktop: Partial<Story> = {
  globals: { viewport: { value: 'desktop' } },
  decorators: [(Story) => <div className="w-74"><Story /></div>],
};
const mobile: Partial<Story> = { globals: { viewport: { value: 'mobile' } } };

const emptyPlay: Story['play'] = async ({ canvas }) => {
  await expect(canvas.getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent(/^0$/);
  await expect(canvas.getByRole('combobox', { name: dict.rx.rightEye })).toHaveTextContent(/^0$/);
  await expect(canvas.queryByRole('button', { name: dict.filters.sidebar.yourRx.close })).not.toBeInTheDocument();
};

/** @summary No power chosen yet: both eyes at 0, pinned at the top of the desktop column (1095:10530). */
export const EmptyDesktop: Story = { ...desktop, play: emptyPlay };
/** @summary No power chosen yet, at the top of the phone's filter sheet (1253:44173). */
export const EmptyMobile: Story = { ...mobile, play: emptyPlay };

const withPower: Partial<Story> = {
  args: { rx: { left: -0.5, right: 0 } },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('combobox', { name: dict.rx.leftEye })).toHaveTextContent('0.5');
  },
};
/** @summary A power chosen for the left eye, drawn as its magnitude (1095:12125). */
export const WithPowerDesktop: Story = { ...desktop, ...withPower };
/** @summary A power chosen for the left eye, in the phone's sheet (1253:57886). */
export const WithPowerMobile: Story = { ...mobile, ...withPower };

const listOpen: Partial<Story> = {
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('combobox', { name: dict.rx.leftEye }));
    const options = await screen.findAllByRole('option');
    await expect(options.map((o) => o.textContent).slice(0, 4)).toEqual(['0', '0.25', '0.5', '0.75']);
    await expect(args.onPick).not.toHaveBeenCalled();
  },
};
/** @summary The left eye's list open: 0, then each power as a magnitude, a whole one with ".0" (1095:11718). */
export const ListOpenDesktop: Story = { ...desktop, ...listOpen };
/** @summary The left eye's list open on a phone (1253:56242, 1253:58346). */
export const ListOpenMobile: Story = { ...mobile, ...listOpen };

/** @summary The mobile page's smaller box, with the X that hides it for the visit (1253:56250, 1253:54891). */
export const WithCloseMobile: Story = {
  ...mobile,
  args: { onClose: fn() },
  play: async ({ canvas, userEvent, args }) => {
    await userEvent.click(canvas.getByRole('button', { name: dict.filters.sidebar.yourRx.close }));
    await expect(args.onClose).toHaveBeenCalledOnce();
  },
};
