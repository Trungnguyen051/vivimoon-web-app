import { cleanup, fireEvent } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

export const isDimmed = () => 'listAsked' in document.documentElement.dataset;
export const listCards = () => [...document.querySelectorAll('[data-arrive="each"] > *')];

/** A link's or a form's own navigation is the router's, which is a stand-in in these tests. */
const noRouter = (e: Event) => e.preventDefault();

/**
 * Call it once in a file of tests on a list that changes in place. It answers the parts `Arrive` has made rise in this test, in order;
 * `length = 0` forgets them. jsdom animates nothing: each part is asked for its animations as it begins (Base UI asks its own parts too).
 */
export function noteRises() {
  const rose: Element[] = [];
  beforeEach(() => {
    rose.length = 0;
    Element.prototype.getAnimations = function (this: HTMLElement) {
      if ('arriving' in this.dataset) rose.push(this);
      return [];
    };
    // jsdom lays nothing out: every part stands in the first view.
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(() => new DOMRect(0, 0, 100, 100));
    window.addEventListener('click', noRouter, true);
    window.addEventListener('submit', noRouter, true);
  });
  afterEach(() => {
    // While the page still listens: the next test's page is a visit's first again.
    fireEvent.popState(window);
    cleanup();
    window.removeEventListener('click', noRouter, true);
    window.removeEventListener('submit', noRouter, true);
    vi.restoreAllMocks();
    Reflect.deleteProperty(Element.prototype, 'getAnimations');
  });
  return rose;
}
