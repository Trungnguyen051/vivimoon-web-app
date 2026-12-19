import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Toast } from './toast';

const text = 'Đã thêm Sandkiss (L -2.50 · R -3.00) vào giỏ';

/** Mirrors the kit's Toast frame: red, green, neutral. Desktop at 1440, Mobile at 375 (the `lg` breakpoint). */
function Sheet() {
  return (
    <div className="flex flex-col gap-12 bg-neutral-6 p-6">
      {(['error', 'success', 'neutral'] as const).map((tone) => (
        <Toast key={tone} tone={tone} onClose={() => {}} closeLabel="Đóng">
          {text}
        </Toast>
      ))}
    </div>
  );
}

const meta = { title: 'UI/Toast', component: Toast, args: { children: text } } satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Sheet /> };
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Sheet /> };
