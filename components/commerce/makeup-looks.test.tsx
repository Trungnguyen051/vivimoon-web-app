import { describe, it, expect, vi, afterEach, onTestFinished } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MakeupLooks } from './makeup-looks';
import { makeupLooks, products } from '@/content/mock';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';

const cards = makeupLooks.map((look) => ({
  id: look.id, title: look.title.vi, image: look.image, video: look.video, lensName: look.lensName, href: `/vi/product/${look.productSlug}`,
}));
const t = getDictionary('vi').articles.makeupLooks;
const show = (looks = cards) => render(<MakeupLooks looks={looks} allHref="/vi/articles/makeup-looks" dict={t} />);
const card = (title: string) => screen.getByRole('heading', { level: 3, name: title }).closest<HTMLElement>('[data-slot="makeup-look"]')!;

/** jsdom plays nothing: `play` and `pause` stand in, firing what a browser fires. Playing itself is proven by the stories. */
const media = (play: (this: HTMLMediaElement) => Promise<void>) => {
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(play);
  return vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function (this: HTMLMediaElement) { fireEvent.pause(this); });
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

  it('gives a play button named after its look to each look with a video, and none to one without', () => {
    show();
    for (const look of cards) {
      const buttons = within(card(look.title)).queryAllByRole('button').map((b) => b.getAttribute('aria-label'));
      expect(buttons, look.id).toEqual(look.video ? [`Phát video: ${look.title}`] : []);
      expect(card(look.title).querySelectorAll('video'), look.id).toHaveLength(look.video ? 1 : 0);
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

  it('goes back to rest when the video breaks after it started', async () => {
    const pause = media(function () { fireEvent.play(this); return Promise.resolve(); });
    show();
    const button = screen.getByRole('button', { name: `Phát video: ${cards[0].title}` });
    await userEvent.click(button);
    expect(button).toHaveAccessibleName(`Tạm dừng video: ${cards[0].title}`);
    fireEvent.error(document.querySelector('video')!);
    expect(pause).toHaveBeenCalled();
    expect(button).toHaveAccessibleName(`Phát video: ${cards[0].title}`);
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
