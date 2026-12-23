import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { ToggleGroup } from '@/components/ui/toggle-group';
import { PowerChip } from './power-chip';

/** Mirrors the kit's "Độ cận" frame (#274): default, selected, disabled, on Neutral/06. */
const meta = { title: 'Commerce/PowerChip', component: PowerChip, args: { value: '0' } } satisfies Meta<typeof PowerChip>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * Use as the reference for the chip's three states side by side: default, selected and disabled.
 *
 * @summary The chip's default, selected and disabled states on the kit's Neutral/06.
 */
export const Desktop: Story = {
  globals: { viewport: { value: 'desktop' } },
  render: () => (
    <ToggleGroup aria-label={getDictionary('vi').rx.power} value={['on']} className="flex-col items-start gap-6 bg-neutral-6 p-6">
      <PowerChip value="off">0</PowerChip>
      <PowerChip value="on">0</PowerChip>
      <PowerChip value="disabled" disabled>0</PowerChip>
    </ToggleGroup>
  ),
};
