import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

/** jsdom loads no picture and lays nothing out: each test says whether the browser has the picture, and where its box is. */
let isLoaded = false;
let top = 0;
/** The part as a visit's first page gets it: what it remembers starts empty. */
let parts: typeof import('./fade-image') & typeof import('./arrive');

beforeEach(async () => {
  isLoaded = false;
  top = 0;
  vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockImplementation(() => isLoaded);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, top, 100, 100));
  vi.resetModules();
  parts = { ...(await import('./fade-image')), ...(await import('./arrive')) };
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const draw = (src = '/a.jpg') => {
  const { FadeImage, ArrivalWatch } = parts;
  return render(<><ArrivalWatch /><FadeImage src={src} alt="lens" width={100} height={100} /></>);
};
const picture = () => screen.getByAltText('lens');
const isHidden = () => picture().dataset.fade === 'waiting';
/** Opens a page by a tap, as every page after a visit's first. */
const tapTo = (src?: string) => {
  const first = draw('/first.jpg');
  fireEvent.click(document.body);
  first.unmount();
  return draw(src);
};

describe('FadeImage', () => {
  it('waits hidden after a tap and fades in when its load ends', () => {
    tapTo();
    expect(isHidden()).toBe(true);
    fireEvent.load(picture());
    expect(picture().dataset.fade).toBe('arrived');
  });

  it('shows at once in the first view of a visit\'s first page', () => {
    draw();
    expect(isHidden()).toBe(false);
    fireEvent.load(picture());
    expect(picture().dataset.fade).toBeUndefined();
  });

  it('fades further down the first page', () => {
    top = window.innerHeight + 1;
    draw();
    expect(isHidden()).toBe(true);
  });

  it('shows at once when the browser has it', () => {
    isLoaded = true;
    tapTo();
    expect(picture().dataset.fade).toBeUndefined();
  });

  it('shows a picture seen before at once, though the browser has to read it from its cache', () => {
    tapTo();
    fireEvent.load(picture());
    cleanup();
    draw();
    expect(isHidden()).toBe(false);
  });

  it('does not stay hidden when the load fails, and has not been seen then', () => {
    tapTo();
    fireEvent.error(picture());
    expect(isHidden()).toBe(false);
    cleanup();
    draw();
    expect(isHidden()).toBe(true);
  });

  it('fades again when it gets another picture', () => {
    const { rerender } = tapTo();
    fireEvent.load(picture());
    const { FadeImage, ArrivalWatch } = parts;
    rerender(<><ArrivalWatch /><FadeImage src="/b.jpg" alt="lens" width={100} height={100} /></>);
    expect(isHidden()).toBe(true);
    fireEvent.load(picture());
    expect(isHidden()).toBe(false);
  });

  it('fades after Back when it was never seen', () => {
    draw('/first.jpg');
    fireEvent.popState(window);
    cleanup();
    draw();
    expect(isHidden()).toBe(true);
  });
});
