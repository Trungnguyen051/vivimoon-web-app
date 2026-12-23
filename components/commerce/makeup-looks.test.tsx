import { describe, it, expect, vi, afterEach, onTestFinished } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MakeupLooks } from './makeup-looks';
import { makeupLooks, products } from '@/content/mock';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';

const cards = makeupLooks.map((look) => ({
  id: look.id, title: look.title.vi, image: look.image, video: look.video, lensName: look.lensName, href: `/vi/product/${look.productSlug}`,
}));
const t = getDictionary('vi').articles.makeupLooks;
const show = (looks = cards) => render(<MakeupLooks looks={looks} allHref="/vi/articles/makeup-looks" dict={t} />);
const card = (title: string) => screen.getByRole('heading', { level: 3, name: title }).closest<HTMLElement>('[data-slot="makeup-look"]')!;

/**
 * jsdom plays nothing: `play`, `pause` and `paused` stand in, firing what a browser fires. A video runs when a test fires `playing`.
 * It lays nothing out either, so the section is given a width: one of none reads as hidden.
 */
const media = () => {
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(1440);
  const on = new Set<HTMLMediaElement>();
  vi.spyOn(HTMLMediaElement.prototype, 'paused', 'get').mockImplementation(function (this: HTMLMediaElement) { return !on.has(this); });
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(async function (this: HTMLMediaElement) { on.add(this); fireEvent.play(this); });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) { if (on.delete(this)) fireEvent.pause(this); });
};
/** What a look's card shows: its button, the round with the triangle, and its video over the picture. */
const parts = (i: number) => {
  const shown = card(cards[i].title);
  const button = within(shown).getByRole('button');
  return { button, round: button.querySelector('span')!, video: shown.querySelector('video')! };
};
const playName = (i: number) => fill(t.play, { title: cards[i].title });
const pauseName = (i: number) => fill(t.pause, { title: cards[i].title });
const atRest = (i: number) => {
  const { button, round, video } = parts(i);
  expect(button).toHaveAccessibleName(playName(i));
  expect(round).not.toHaveClass('invisible');
  expect(round).not.toHaveClass('animate-pulse');
  expect(video).toHaveClass('invisible');
};
afterEach(() => vi.restoreAllMocks());

describe('MakeupLooks', () => {
  it('shows every look with its picture, its title and a link to the lens worn in it', () => {
    show();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual(cards.map((look) => look.title));
    for (const look of cards) {
      const link = within(card(look.title)).getByRole('link', { name: `Lens dùng: ${look.lensName}` });
      expect(link).toHaveAttribute('href', look.href);
      expect(card(look.title).querySelector('img')!.getAttribute('src')).toContain(encodeURIComponent(look.image));
    }
  });

  it.each(locales)('gives a play button named after its look to each look with a video, and none to one without (%s)', async (locale) => {
    media();
    const words = getDictionary(locale).articles.makeupLooks;
    const own = makeupLooks.map((look, i) => ({ ...cards[i], title: look.title[locale] }));
    render(<MakeupLooks looks={own} allHref={`/${locale}/articles/makeup-looks`} dict={words} />);
    for (const look of own) {
      const buttons = within(card(look.title)).queryAllByRole('button');
      expect(buttons.map((b) => b.getAttribute('aria-label')), look.id).toEqual(look.video ? [`${locale === 'vi' ? 'Phát video' : 'Play video'}: ${look.title}`] : []);
      expect(card(look.title).querySelectorAll('video'), look.id).toHaveLength(look.video ? 1 : 0);
      if (!look.video) continue;
      await userEvent.click(buttons[0]);
      expect(buttons[0]).toHaveAccessibleName(`${locale === 'vi' ? 'Tạm dừng video' : 'Pause video'}: ${look.title}`);
    }
  });

  it('draws no control bar and keeps the sound on', () => {
    show();
    for (const video of document.querySelectorAll('video')) {
      expect(video).not.toHaveAttribute('controls');
      expect(video.muted).toBe(false);
    }
  });

  it('stays at rest, with no error, when the browser refuses to play', async () => {
    // Not a spy: a spy handles the refusal itself, and an unhandled one is what must fail here.
    const { play } = HTMLMediaElement.prototype;
    HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('not allowed', 'NotAllowedError'));
    onTestFinished(() => { HTMLMediaElement.prototype.play = play; });
    show();
    const button = screen.getByRole('button', { name: `Phát video: ${cards[0].title}` });
    await userEvent.click(button);
    expect(button).toHaveAccessibleName(`Phát video: ${cards[0].title}`);
  });

  it('keeps the play button, pulsing, from the press until the video runs, then hides it', async () => {
    media();
    show();
    const { button, round, video } = parts(0);
    atRest(0);
    await userEvent.click(button);
    expect(button).toHaveAccessibleName(pauseName(0));
    expect(round).toHaveClass('animate-pulse');
    expect(round).not.toHaveClass('invisible');
    expect(video).toHaveClass('invisible');
    fireEvent.playing(video);
    expect(round).toHaveClass('invisible');
    expect(round).not.toHaveClass('animate-pulse');
    expect(video).not.toHaveClass('invisible');

    // Paused, then on again: the paused frame stays, never the picture.
    await userEvent.click(button);
    expect(button).toHaveAccessibleName(playName(0));
    expect(round).not.toHaveClass('invisible');
    expect(round).not.toHaveClass('animate-pulse');
    expect(video).not.toHaveClass('invisible');
    await userEvent.click(button);
    expect(round).toHaveClass('animate-pulse');
    expect(video).not.toHaveClass('invisible');
    fireEvent.playing(video);
    expect(round).toHaveClass('invisible');
  });

  it('cancels with a press while the video loads', async () => {
    media();
    show();
    const { button, video } = parts(0);
    await userEvent.click(button);
    await userEvent.click(button);
    expect(video.paused).toBe(true);
    atRest(0);
  });

  it('plays one video at a time, also one started without its button, as a media key does', async () => {
    media();
    show();
    const [first, second] = [parts(0), parts(1)];
    await userEvent.click(first.button);
    fireEvent.playing(first.video);
    await second.video.play();
    expect(first.video.paused).toBe(true);
    expect(second.video.paused).toBe(false);
    expect(first.button).toHaveAccessibleName(playName(0));
    expect(second.button).toHaveAccessibleName(pauseName(1));
  });

  it('pauses a video started without its button when the page hides the section', async () => {
    media();
    let resize: (width: number) => void;
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: (entries: { contentRect: { width: number } }[]) => void) { resize = (width) => callback([{ contentRect: { width } }]); }
      observe() {}
      disconnect() {}
    });
    onTestFinished(() => { cleanup(); vi.unstubAllGlobals(); });
    show();
    const { video } = parts(1);
    await video.play();
    resize!(1440);
    expect(video.paused).toBe(false);
    resize!(0);
    expect(video.paused).toBe(true);
  });

  // A keyboard's play key calls `play()` on the last video, which may be one the page has since hidden.
  it('pauses at once a video that starts while the section has no width', async () => {
    media();
    show();
    const { video } = parts(1);
    Object.defineProperty(video.closest('section'), 'offsetWidth', { value: 0 });
    await video.play();
    expect(video.paused).toBe(true);
    atRest(1);
  });

  it.each(['while it loads', 'after it started'])('goes back to rest when the video breaks %s, and the next press loads it again', async (when) => {
    media();
    const load = vi.spyOn(HTMLMediaElement.prototype, 'load').mockImplementation(() => {});
    show();
    const { button, round, video } = parts(0);
    await userEvent.click(button);
    if (when === 'after it started') fireEvent.playing(video);
    Object.defineProperty(video, 'error', { value: { code: 2 } });
    fireEvent.error(video);
    expect(video.paused).toBe(true);
    atRest(0);
    expect(load).not.toHaveBeenCalled();
    await userEvent.click(button);
    expect(load).toHaveBeenCalledOnce();
    expect(video.paused).toBe(false);
    expect(round).toHaveClass('animate-pulse');
  });
});

describe('the Makeup Look fixtures', () => {
  it('every look has its words in every locale', () => {
    for (const look of makeupLooks) {
      for (const locale of locales) expect(look.title[locale].trim(), `${look.id} ${locale}`).not.toBe('');
    }
  });

  /** A caption naming a lens nobody sells, or a card opening a `notFound()`, ships green: nothing type-checks a slug. */
  it('wears a lens the catalog actually sells, under the name the catalog gives it', () => {
    for (const look of makeupLooks) {
      const product = products.find((p) => p.slug === look.productSlug);
      expect(product, `${look.id} points at a product that does not exist`).toBeDefined();
      expect(look.lensName, `${look.id} names its lens differently from the catalog`).toBe(product!.name);
    }
  });

  it('gives each look its own picture', () => {
    const images = makeupLooks.map((look) => look.image);
    expect(new Set(images).size).toBe(images.length);
  });
});
