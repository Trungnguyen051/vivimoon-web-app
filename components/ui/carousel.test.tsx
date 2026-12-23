import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { LG_UP } from '@/lib/utils/breakpoints';
import { Carousel, CarouselContent, CarouselItem, CarouselNext, CarouselPrevious, useCarousel } from './carousel';

/** Each media query that matches now; `cross` changes one, as a resize or a setting does. */
const on = new Set<string>();
const listeners = new Map<string, Set<() => void>>();
const cross = (query: string, matches: boolean) => act(() => {
  if (matches) on.add(query); else on.delete(query);
  // A copy: Embla listens again, on the same query, from inside its own answer.
  [...(listeners.get(query) ?? [])].forEach((heard) => heard());
});

/** jsdom lays nothing out, so three slides of 400 stand in a window of `width`. Embla also needs a margin written out: jsdom answers '' for none. */
let width = 500;
const size = (el: HTMLElement) => (el.getAttribute('role') === 'group' ? 400 : width);

beforeEach(() => {
  on.clear(); listeners.clear(); width = 500;
  vi.stubGlobal('matchMedia', (query: string) => ({
    get matches() { return on.has(query); },
    addEventListener: (_: string, heard: () => void) => listeners.set(query, (listeners.get(query) ?? new Set()).add(heard)),
    removeEventListener: (_: string, heard: () => void) => listeners.get(query)?.delete(heard),
  }));
  // Embla lets a carousel be dragged only where it is laid out.
  vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockReturnValue(document.body);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) { return size(this); });
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return this.getAttribute('role') === 'group' ? [...this.parentElement!.children].indexOf(this) * 400 : 0;
  });
});
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

const Count = () => <output>{useCarousel().count}</output>;
const parts = (opts?: Parameters<typeof Carousel>[0]['opts']) => (
  <Carousel aria-label="Photos" labels={{ carousel: 'băng chuyền', slide: 'ảnh' }} opts={{ align: 'start', containScroll: 'trimSnaps', ...opts }}>
    <CarouselContent>{[1, 2, 3].map((n) => <CarouselItem key={n} aria-label={`${n}/3`} style={{ marginRight: 0 }} />)}</CarouselContent>
    <Count />
    <CarouselPrevious aria-label="Previous" />
    <CarouselNext aria-label="Next" />
  </Carousel>
);
const row = (opts?: Parameters<typeof Carousel>[0]['opts']) => render(parts(opts));
const count = () => screen.getByRole('status').textContent;
const off = (name: string) => screen.getByRole('button', { name }).getAttribute('aria-disabled') === 'true';
const slidesAt = () => screen.getAllByRole('group')[0].parentElement!.style.transform;

describe('Carousel', () => {
  it('counts its stops and turns its arrows on and off as the window crosses the desktop width', () => {
    row({ active: false, breakpoints: { [LG_UP]: { active: true } } });
    expect(count()).toBe('0');
    // The browser scrolls the row itself here, so the key is left to it.
    expect(fireEvent.keyDown(screen.getByRole('button', { name: 'Next' }), { key: 'ArrowRight' })).toBe(true);

    cross(LG_UP, true);
    expect(count()).toBe('3');
    expect([off('Previous'), off('Next')]).toEqual([true, false]);

    cross(LG_UP, false);
    expect(count()).toBe('0');

    width = 1200;
    cross(LG_UP, true);
    expect(count()).toBe('1');
    expect([off('Previous'), off('Next')]).toEqual([true, true]);
  });

  it('calls itself and its slides by the words it is given', () => {
    row();
    expect(screen.getByRole('region', { name: 'Photos' })).toHaveAttribute('aria-roledescription', 'băng chuyền');
    for (const slide of screen.getAllByRole('group')) expect(slide).toHaveAttribute('aria-roledescription', 'ảnh');
  });

  it('never turns an arrow off when it loops, in the server\'s page either', () => {
    expect(renderToString(parts({ loop: true }))).not.toContain('aria-disabled=');
    row({ loop: true });
    expect([off('Previous'), off('Next')]).toEqual([false, false]);
    cleanup();

    // Embla drops `loop` where its slides all fit.
    width = 1200;
    row({ loop: true });
    expect([off('Previous'), off('Next')]).toEqual([false, false]);
  });

  it('goes to the next slide at once under reduced motion, where it otherwise glides', () => {
    row();
    const start = slidesAt();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(slidesAt()).toBe(start);

    cross('(prefers-reduced-motion: reduce)', true);
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(slidesAt()).toBe('translate3d(-700px,0px,0px)');
  });

  it('does not glide after a drag is let go under reduced motion', async () => {
    on.add('(prefers-reduced-motion: reduce)');
    row();
    const frames = async (n: number) => { while (n--) await new Promise(requestAnimationFrame); };
    const slide = screen.getAllByRole('group')[0];
    fireEvent.mouseDown(slide, { clientX: 400, button: 0 });
    for (const clientX of [380, 250, 100]) { fireEvent.mouseMove(document, { clientX }); await frames(2); }
    fireEvent.mouseUp(document, { clientX: 100 });
    await frames(3);
    expect(slidesAt()).toBe('translate3d(-400px,0px,0px)');
  });
});
