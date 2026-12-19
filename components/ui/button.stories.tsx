import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { ChevronLeft, ChevronRight } from '@untitledui/icons';
import { Button, buttonTones } from './button';

/**
 * Mirrors the kit's Button frame (UI kit › Buttons & Actions): each size shows solid then
 * outline in gold, black, white, red and disabled, then the link. Desktop renders at 1440,
 * Mobile at 375 — the kit's Device property is the `lg` breakpoint, not a prop.
 */
function Matrix({ size }: { size: 'lg' | 'sm' }) {
  return (
    <div className="flex flex-col gap-6">
      {(['solid', 'outline'] as const).map((variant) => (
        <div key={variant} className="flex flex-wrap items-center gap-6">
          {buttonTones.map((tone) => (
            <Button key={tone} variant={variant} tone={tone} size={size}>
              Text
            </Button>
          ))}
          <Button variant={variant} size={size} disabled>
            Text
          </Button>
        </div>
      ))}
      <div className="flex flex-wrap items-center gap-6">
        <Button variant="link" size={size}>
          Text
        </Button>
        <Button variant="solid" size={size}>
          <ChevronLeft />
          Text
          <ChevronRight />
        </Button>
        <Button variant="link" size={size}>
          Text
          <ChevronRight />
        </Button>
      </div>
    </div>
  );
}

function Sheet() {
  return (
    // Neutral/06 behind the matrix, as in the kit frame, so white buttons stay visible.
    <div className="flex flex-col gap-12 bg-neutral-6 p-6">
      <Matrix size="lg" />
      <Matrix size="sm" />
    </div>
  );
}

const meta = { title: 'UI/Button', component: Button } satisfies Meta<typeof Button>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Sheet /> };
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Sheet /> };
