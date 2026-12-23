import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, waitFor } from 'storybook/test';
import { holdFirstFrame, playOnFirstFrame } from '@/.storybook/first-frame';
import { makeupLooks } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { MakeupLooks } from './makeup-looks';

const t = getDictionary('vi').articles.makeupLooks;
/** The mock read's looks, as the page hands them over. The last has no video. */
const looks = makeupLooks.map((look) => ({
  id: look.id, title: look.title.vi, image: look.image, video: look.video, lensName: look.lensName, href: `/vi/product/${look.productSlug}`,
}));

/** "Makeup look cùng Vivimoon" on the Knowledge list, fed by the mock read: desktop `1090:1370`, phone `1141:12569`. */
const meta = {
  title: 'Knowledge/MakeupLooks',
  component: MakeupLooks,
  // Contrast rule off until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1); remove it once fixed.
  parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } },
  /** Edge to edge, as on the page: `-m-6` undoes the preview's padding. */
  decorators: [(Story) => <div className="-m-6"><Story /></div>],
  args: { looks, allHref: '/vi/articles/makeup-looks', dict: t },
} satisfies Meta<typeof MakeupLooks>;

export default meta;
type Story = StoryObj<typeof meta>;
type Context = Parameters<NonNullable<Story['play']>>[0];

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });
const playName = (i: number) => fill(t.play, { title: looks[i].title });
const pauseName = (i: number) => fill(t.pause, { title: looks[i].title });
const cardsOf = (canvasElement: HTMLElement) => [...canvasElement.querySelectorAll<HTMLElement>('[data-slot="makeup-look"]')];
const videoOf = (canvasElement: HTMLElement, i: number) => cardsOf(canvasElement)[i].querySelector('video')!;
/** The round with the triangle, which hides while the video plays. */
const roundOf = (canvasElement: HTMLElement, i: number) => cardsOf(canvasElement)[i].querySelector('button > span')!;
/** Every card as high as drawn, in a row wider than the screen, with no arrows. */
const drawsRow = async ({ canvas, canvasElement }: Context, height: number) => {
  for (const card of cardsOf(canvasElement)) await expect(Math.round(card.getBoundingClientRect().height)).toBe(height);
  const row = cardsOf(canvasElement)[0].parentElement!;
  await expect(row.scrollWidth).toBeGreaterThan(row.clientWidth);
  await expect(canvas.getAllByRole('button')).toHaveLength(looks.filter((look) => look.video).length);
};

/** @summary Use to check the desktop section against `1090:1370`: five cards on the gold band, the fifth cut by the page's edge, no arrows. */
export const DefaultDesktop: Story = {
  ...at('desktop'),
  play: async (context) => {
    const { canvas } = context;
    await drawsRow(context, 446);
    await expect(canvas.getByText(t.line)).toBeVisible();
    await expect(canvas.getByText(t.lineMobile)).not.toBeVisible();
    await expect(canvas.queryByRole('link', { name: t.all })).toBeNull();
  },
};

/** @summary Use to check the phone section against `1141:12569`: cards 318 high in a row that swipes, "Xem tất cả video" under it. */
export const DefaultMobile: Story = {
  ...at('mobile'),
  play: async (context) => {
    const { canvas } = context;
    await drawsRow(context, 318);
    await expect(canvas.getByText(t.lineMobile)).toBeVisible();
    await expect(canvas.getByText(t.line)).not.toBeVisible();
    await expect(canvas.getByRole('link', { name: t.all })).toHaveStyle({ color: 'rgb(153, 126, 79)' });
  },
};

/** One card, then another: only the second plays, with sound, and it goes back to its picture at its end. Then the first again, held for the shot. */
const oneAtATime: Story['play'] = async ({ canvas, canvasElement, userEvent }) => {
  const [first, second] = [videoOf(canvasElement, 0), videoOf(canvasElement, 1)];
  await userEvent.click(canvas.getByRole('button', { name: playName(0) }));
  await waitFor(() => expect(first.currentTime).toBeGreaterThan(0), { timeout: 4000 });
  await expect(first).toBeVisible();
  await expect(first.muted).toBe(false);

  await userEvent.click(canvas.getByRole('button', { name: playName(1) }));
  await waitFor(() => expect(second.currentTime).toBeGreaterThan(0), { timeout: 4000 });
  await expect([...canvasElement.querySelectorAll('video')].filter((video) => !video.paused)).toEqual([second]);
  await expect(canvas.getByRole('button', { name: playName(0) })).toBeVisible();
  await expect(canvas.getByRole('button', { name: pauseName(1) })).toBeVisible();

  // To the end by speed: Storybook's server sends no part of a file, so a jump forward does nothing.
  second.playbackRate = 16;
  await canvas.findByRole('button', { name: playName(1) }, { timeout: 4000 });
  await waitFor(() => expect(second).not.toBeVisible());

  await userEvent.click(canvas.getByRole('button', { name: playName(0) }));
  await playOnFirstFrame(first);
  // The focus ring after a story's press is one a mouse or a finger does not bring.
  canvas.getByRole('button', { name: pauseName(0) }).blur();
  await expect(canvas.getByRole('button', { name: pauseName(0) })).toBeVisible();
  await expect(roundOf(canvasElement, 0)).not.toBeVisible();
};
/** @summary Use to see a video playing in its card at 1440: it fills the picture, with no play button and no control bar. */
export const PlayingDesktop: Story = { ...at('desktop'), play: oneAtATime };
/** @summary Use to see a video playing in its card on a phone. */
export const PlayingMobile: Story = { ...at('mobile'), play: oneAtATime };

/**
 * A second press pauses, and a third goes on from there. The keyboard's focus stays on the button all along. A section that the
 * page hides pauses its video too.
 * @summary Use to see a paused video on a phone: its frame stays, with the play button over it.
 */
export const PausedMobile: Story = {
  ...at('mobile'),
  play: async ({ canvas, canvasElement, userEvent }) => {
    const video = videoOf(canvasElement, 0);
    const button = canvas.getByRole('button', { name: playName(0) });
    button.focus();
    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(video.currentTime).toBeGreaterThan(0), { timeout: 4000 });
    await expect(button).toHaveAccessibleName(pauseName(0));
    await expect(button).toHaveFocus();

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(button).toHaveAccessibleName(playName(0)));
    await expect(video.paused).toBe(true);
    await expect(button).toHaveFocus();
    const pausedAt = video.currentTime;

    await userEvent.keyboard('{Enter}');
    await waitFor(() => expect(video.currentTime).toBeGreaterThan(pausedAt), { timeout: 4000 });
    canvasElement.style.display = 'none';
    await waitFor(() => expect(video.paused).toBe(true));
    canvasElement.style.display = '';

    await userEvent.click(button);
    await holdFirstFrame(video);
    button.blur();
    await expect(video).toBeVisible();
    await expect(roundOf(canvasElement, 0)).toBeVisible();
  },
};

const noVideo = { looks: looks.map(({ video: _video, ...look }) => look) };
const noPlay: Story['play'] = async ({ canvas, canvasElement }) => {
  await expect(canvas.queryByRole('button')).toBeNull();
  await expect(canvasElement.querySelector('video')).toBeNull();
  await expect(canvas.getAllByRole('link', { name: /^Lens dùng/ })).toHaveLength(looks.length);
};
/** @summary Use for looks the API sends without a video: the picture alone, with no play button, at 1440. */
export const WithoutVideoDesktop: Story = { ...at('desktop'), args: noVideo, play: noPlay };
/** @summary Use for looks the API sends without a video, on a phone. */
export const WithoutVideoMobile: Story = { ...at('mobile'), args: noVideo, play: noPlay };

/** @summary Use to check long content on a phone: a long title or lens name is cut with "…", so every card stays 318 high. */
export const LongWordsMobile: Story = {
  ...at('mobile'),
  args: { looks: looks.map((look, i) => (i === 0 ? { ...look, title: 'Look khói lạnh cho buổi tiệc cuối năm', lensName: 'Mystic Daily Colored' } : look)) },
  play: (context) => drawsRow(context, 318),
};
