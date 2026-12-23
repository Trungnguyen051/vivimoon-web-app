import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, fireEvent, screen, waitFor } from 'storybook/test';
import { QuickAdd } from '@/components/commerce/quick-add';
import { useGuestRxStore } from '@/features/session/default-rx';
import { useSessionStore } from '@/features/session/session-store';
import { mockCatalog } from '@/lib/api/resources/catalog/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious } from './carousel';
import { restsAtStart } from './carousel-play';
import { Input } from './input';

const dict = getDictionary('vi');
const t = dict.pdp.photos;
const lens = (await mockCatalog.getProductBySlug('savage-gray'))!;
const card = 'flex h-40 w-full items-center justify-center rounded-2xl bg-neutral-6 text-title-20 text-neutral-1';
const arrow = 'size-10 rounded-full border border-neutral-4';

/** Four slides, each the whole width; the first holds what the story gives it. */
const meta = {
  title: 'Kit/Carousel',
  component: Carousel,
  subcomponents: { CarouselContent, CarouselItem, CarouselPrevious, CarouselNext },
  args: { labels: dict.common, 'aria-label': t.title, className: 'flex flex-col gap-4', children: 1 },
  render: ({ children, ...args }) => (
    <Carousel {...args}>
      <CarouselContent>
        {[children, 2, 3, 4].map((slide, i) => (
          <CarouselItem key={i} aria-label={`${i + 1}/4`} className="w-full"><div className={card}>{slide}</div></CarouselItem>
        ))}
      </CarouselContent>
      <div className="flex justify-center gap-3">
        <CarouselPrevious aria-label={dict.common.previousSlide} className={arrow} />
        <CarouselNext aria-label={dict.common.nextSlide} className={arrow} />
      </div>
    </Carousel>
  ),
} satisfies Meta<typeof Carousel>;
export default meta;
type Story = StoryObj<typeof meta>;
type PlayContext = Parameters<NonNullable<Story['play']>>[0];

const at = (value: 'desktop' | 'mobile') => ({ globals: { viewport: { value } } });
/** The arrow is off only while the first slide is the chosen one. */
const onFirstSlide = (canvas: PlayContext['canvas']) => expect(canvas.getByRole('button', { name: dict.common.previousSlide })).toHaveAttribute('aria-disabled', 'true');
const measured = (canvas: PlayContext['canvas']) => waitFor(() => expect(canvas.getByRole('button', { name: dict.common.nextSlide })).not.toHaveAttribute('aria-disabled'));

const arrows: Story['play'] = async ({ canvas, userEvent }) => {
  await measured(canvas);
  const previous = canvas.getByRole('button', { name: dict.common.previousSlide });
  const next = canvas.getByRole('button', { name: dict.common.nextSlide });
  await onFirstSlide(canvas);
  next.focus();
  await userEvent.keyboard('{ArrowRight}{Enter}{ArrowRight}');
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await expect(next).toHaveFocus();
  // Alt and an arrow is the browser's Back.
  await expect(fireEvent.keyDown(next, { key: 'ArrowLeft', altKey: true })).toBe(true);
  await expect(next).toHaveAttribute('aria-disabled', 'true');
  await userEvent.keyboard('{ArrowLeft}{ArrowLeft}{ArrowLeft}');
  await onFirstSlide(canvas);
  await expect(previous).not.toHaveFocus();
  await restsAtStart(canvas);
  next.blur();
};

/**
 * Use for slides that stay a carousel at every width: the arrows and the arrow keys move it, and an arrow turns off at its end.
 *
 * @summary A carousel with its two arrows on desktop, on its first slide.
 */
export const Desktop: Story = { ...at('desktop'), play: arrows };
/**
 * Use to check it on a phone, where a finger moves it too; for a row that only swipes there, see `SectionCarousel`.
 *
 * @summary A carousel with its two arrows on a phone.
 */
export const Mobile: Story = { ...at('mobile'), play: arrows };

/**
 * Use to check that what a slide holds keeps its own arrow keys: a field moves its text cursor, a film seeks, the carousel stays.
 *
 * @summary A slide with a field and a film that use the arrow keys.
 */
export const ContentKeepsItsKeys: Story = {
  tags: ['!manifest'],
  ...at('desktop'),
  args: {
    children: (
      <div className="flex items-center gap-4">
        <Input aria-label={dict.common.search} defaultValue="Aqua" />
        <video aria-label={t.title} src="/videos/tv-1.webm" poster="/images/products-home/tv-1.jpg" controls preload="none" className="h-36" />
      </div>
    ),
  },
  play: async ({ canvas, canvasElement }) => {
    await measured(canvas);
    for (const own of [canvas.getByRole('textbox'), canvasElement.querySelector('video')!]) {
      await expect(fireEvent.keyDown(own, { key: 'ArrowRight' })).toBe(true);
      await onFirstSlide(canvas);
    }
  },
};

const quickAdd: Story['play'] = async ({ canvas, userEvent }) => {
  await measured(canvas);
  await userEvent.click(canvas.getByRole('button', { name: `${dict.common.addToCart} ${lens.name}` }));
  const popup = await screen.findByRole('dialog', { name: dict.quickAdd.title });
  await waitFor(async () => expect(popup).toContainElement(document.activeElement as HTMLElement));
  const pair = screen.getByRole('button', { name: dict.pdp.unitOptions.pair });
  pair.focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect(screen.getByRole('button', { name: dict.pdp.unitOptions.single })).toHaveFocus();
  const powers = [...screen.getByRole('group', { name: dict.rx.leftGrid }).querySelectorAll<HTMLElement>('button:not([aria-disabled="true"]):not(:disabled)')];
  powers[0].focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect(powers[1]).toHaveFocus();
  // Nothing in the pop-up takes this one: it is still not the carousel's.
  await expect(fireEvent.keyDown(popup, { key: 'ArrowRight' })).toBe(true);
  await userEvent.keyboard('{Escape}');
  await waitFor(async () => expect(popup).not.toBeInTheDocument());
  await onFirstSlide(canvas);
  (document.activeElement as HTMLElement).blur();
};
const withQuickAdd = {
  args: { children: <QuickAdd product={lens} locale="vi" dict={dict} onSelect={() => {}} /> },
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1), as in QuickAdd's stories.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } }, nextjs: { appDirectory: true } },
  beforeEach: () => {
    useSessionStore.setState({ user: null, status: 'anonymous' });
    useGuestRxStore.setState({ rx: null, loaded: true });
  },
  play: quickAdd,
} satisfies Partial<Story>;

/**
 * Use to check that a pop-up opened from a slide keeps the arrow keys, here for quick-add's powers, while the carousel behind it stays.
 *
 * @summary Quick-add opened from a slide on desktop.
 */
export const QuickAddInASlideDesktop: Story = { ...at('desktop'), ...withQuickAdd, tags: ['!manifest'] };
/**
 * Use for the same check on a phone, where quick-add is a sheet.
 *
 * @summary Quick-add opened from a slide on a phone.
 */
export const QuickAddInASlideMobile: Story = { ...at('mobile'), ...withQuickAdd, tags: ['!manifest'] };
