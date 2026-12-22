import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { Toast, ToastClose, ToastContent, ToastProvider, ToastTitle } from './toast';

const text = 'Đã thêm Sandkiss (L -2.50 · R -3.00) vào giỏ';

/** Mirrors the kit's Toast frame: red, green, neutral. Desktop at 1440, Mobile at 375 (the `lg` breakpoint). */
function Sheet() {
  return (
    <ToastProvider>
      <div className="flex flex-col gap-12 bg-neutral-6 p-6">
        {(['error', 'success', 'neutral'] as const).map((tone) => (
          <Toast key={tone} toast={{ id: tone, type: tone, title: text }}>
            <ToastContent>
              <ToastTitle />
              <ToastClose aria-label="Đóng" />
            </ToastContent>
          </Toast>
        ))}
      </div>
    </ToastProvider>
  );
}

const meta = { title: 'UI/Toast', component: Toast, args: { toast: { id: 'success', type: 'success', title: text } } } satisfies Meta<typeof Toast>;

export default meta;
type Story = StoryObj<typeof meta>;

/**
 * The three tones the kit draws (error, success, neutral) at desktop width, 360 wide.
 *
 * @summary Toast tones at desktop width.
 */
export const Desktop: Story = { globals: { viewport: { value: 'desktop' } }, render: () => <Sheet /> };
/**
 * The same tones at mobile width, 343 wide with smaller type.
 *
 * @summary Toast tones at mobile width.
 */
export const Mobile: Story = { globals: { viewport: { value: 'mobile' } }, render: () => <Sheet /> };
