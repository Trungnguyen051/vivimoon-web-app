import { cleanup, render, screen } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TabLink, TabLinks } from './tabs';

/** jsdom lays nothing out, so five links of 100 stand in a row 300 wide. */
beforeEach(() => {
  vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(300);
  vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(500);
  vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
  vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return [...this.parentElement!.children].indexOf(this) * 100;
  });
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

/** The row as the server sends it, moved by the shopper to `swiped`; then its scripts arrive. Tells where it stands. */
function wakeUp(current: number, swiped: number) {
  const row = (
    <TabLinks aria-label="Orders">
      {[1, 2, 3, 4, 5].map((n) => <TabLink key={n} href={`#${n}`} current={n === current}>{n}</TabLink>)}
    </TabLinks>
  );
  const container = document.body.appendChild(document.createElement('div'));
  container.innerHTML = renderToString(row);
  const nav = screen.getByRole('navigation');
  nav.scrollLeft = swiped;
  render(row, { container, hydrate: true });
  expect(screen.getByRole('navigation')).toBe(nav);
  return nav.scrollLeft;
}

describe('TabLinks', () => {
  it('stays where the shopper swiped it before the scripts arrived', () => {
    expect(wakeUp(1, 140)).toBe(140);
    cleanup();
    expect(wakeUp(5, 40)).toBe(40);
  });

  it('shows its current link when nobody moved it', () => {
    expect(wakeUp(5, 0)).toBe(200);
    cleanup();
    expect(wakeUp(1, 0)).toBe(0);
  });
});
