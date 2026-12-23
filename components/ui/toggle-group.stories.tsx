import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect } from 'storybook/test';
import { ToggleGroup, ToggleGroupItem } from './toggle-group';

/** The product list's three photo views (1095:12358, 1125:314). */
function Views() {
  const [value, setValue] = useState(['closeUp']);
  return (
    <ToggleGroup variant="segmented" aria-label="Kiểu ảnh" value={value} onValueChange={setValue}>
      <ToggleGroupItem value="closeUp">Cận mắt</ToggleGroupItem>
      <ToggleGroupItem value="eye">Lens</ToggleGroupItem>
      <ToggleGroupItem value="face">Ảnh mẫu</ToggleGroupItem>
    </ToggleGroup>
  );
}

/**
 * The `segmented` look, for a few views of the same list side by side. The `default` look draws nothing of its own:
 * see Commerce/PowerChip for the power chips and Commerce/CollectionFilters for the colour chips, a `multiple` set.
 *
 * @summary A set of toggle buttons with one Tab stop, one of them always chosen.
 */
const meta = { title: 'UI/ToggleGroup', component: ToggleGroup } satisfies Meta<typeof ToggleGroup>;

export default meta;
type Story = StoryObj<typeof meta>;

/** One Tab stop, arrow keys that move without picking, Space that picks, and a chosen button that stays chosen. Ends as it began, for the shot. */
const oneStop: Story['play'] = async ({ canvas, userEvent }) => {
  const [closeUp, eye, face] = canvas.getAllByRole('button');
  await userEvent.tab();
  await expect(closeUp).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect(eye).toHaveFocus();
  await expect(closeUp).toHaveAttribute('aria-pressed', 'true');
  await userEvent.keyboard('[Space]');
  await expect(eye).toHaveAttribute('aria-pressed', 'true');
  await expect(closeUp).toHaveAttribute('aria-pressed', 'false');
  await userEvent.keyboard('[Space]');
  await expect(eye).toHaveAttribute('aria-pressed', 'true');
  await userEvent.keyboard('{ArrowRight}');
  await expect(face).toHaveFocus();
  await userEvent.tab();
  await expect(canvas.getByRole('group', { name: 'Kiểu ảnh' })).not.toContainElement(document.activeElement as HTMLElement);
  await userEvent.click(closeUp);
  closeUp.blur();
};

/**
 * Use for a few views of the same list side by side, as the product list's photo views: the
 * chosen button is filled Neutral/01 on a Neutral/06 tray.
 *
 * @summary The segmented set at desktop width, 140px each.
 */
export const SegmentedDesktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => <div className="bg-white p-6"><Views /></div>,
  play: oneStop,
};
/**
 * @summary Check on a phone that the three segmented buttons share the full width and their labels still fit.
 */
export const SegmentedMobile: Story = {
  globals: { viewport: { value: 'mobile' } },
  render: () => <div className="bg-white p-6"><Views /></div>,
  play: oneStop,
};
