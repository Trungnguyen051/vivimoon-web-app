import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { delay, http } from 'msw';
import { expect, waitFor } from 'storybook/test';
import { ArrivalWatch } from './arrive';
import { FadeImage } from './fade-image';

/** A page opened by a tap: on a visit's first page a picture in the first view shows at once. */
function TappedPage({ src, alt }: { src: string; alt: string }) {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="flex w-60 flex-col gap-4">
      <ArrivalWatch />
      <button type="button" onClick={() => setIsOpen(true)} className="text-body-16 text-neutral-1">Open the lens</button>
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-neutral-5">
        {isOpen ? <FadeImage src={src} alt={alt} fill sizes="240px" className="object-cover" /> : null}
      </div>
    </div>
  );
}

const meta = {
  title: 'Shell/FadeImage',
  component: FadeImage,
  args: { src: '/images/makeup-pink.jpg', alt: 'Makeup in pink' },
  render: ({ src, alt }) => <TappedPage src={String(src)} alt={alt} />,
  // `ArrivalWatch` reads the address.
  parameters: { nextjs: { appDirectory: true } },
  globals: { viewport: { value: 'desktop' } },
} satisfies Meta<typeof FadeImage>;
export default meta;

type Story = StoryObj<typeof meta>;

/**
 * Use to check the wait: the picture is asked for and not there, so the grey box stands.
 *
 * @summary The grey box while the picture loads.
 */
export const Loading: Story = {
  args: { src: '/images/makeup-smoky.jpg', alt: 'Smoky makeup' },
  beforeEach: ({ msw }) => {
    msw.use(http.get('*/images/makeup-smoky.jpg', () => delay('infinite')));
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open the lens' }));
    await waitFor(() => expect(canvas.getByRole('img', { name: 'Smoky makeup' })).toHaveStyle({ opacity: '0' }));
  },
};

/**
 * Use for the end of the load: the picture has faded in and covers its box.
 *
 * @summary The picture, arrived.
 */
export const Arrived: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'Open the lens' }));
    const picture = canvas.getByRole<HTMLImageElement>('img', { name: 'Makeup in pink' });
    await waitFor(() => expect(picture.naturalWidth).toBeGreaterThan(0));
    await waitFor(() => expect(picture).toHaveStyle({ opacity: '1' }));
  },
};
