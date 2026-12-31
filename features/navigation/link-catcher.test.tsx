import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { LinkCatcher } from './link-catcher';

const push = vi.fn();
vi.mock('next/navigation', () => ({ useRouter: () => ({ push }) }));

afterEach(cleanup);
beforeEach(() => push.mockClear());

/** Taps the link's text; true when the browser is left to open it itself. */
const tap = (attributes: React.ComponentProps<'a'>, click?: MouseEventInit) => {
  render(<><LinkCatcher /><a {...attributes}><span>Link</span></a></>);
  return fireEvent.click(screen.getByText('Link'), click);
};
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));
const VOUCHERS = `${window.location.origin}/vi/account/vouchers?tab=used`;

it('taps a link nobody answered once more, so the link itself opens it', async () => {
  // Deaf at the first tap, as React is during the picture.
  const onClick = vi.fn((e: React.MouseEvent) => { if (onClick.mock.calls.length > 1) e.preventDefault(); });
  expect(tap({ href: VOUCHERS, onClick })).toBe(false);
  await nextFrame();
  expect(onClick).toHaveBeenCalledTimes(2);
  expect(push).not.toHaveBeenCalled();
});

it('opens a link with the router when it does not answer the second tap either', async () => {
  expect(tap({ href: VOUCHERS })).toBe(false);
  await nextFrame();
  expect(push).toHaveBeenCalledExactlyOnceWith(VOUCHERS);
});

it.each<[string, (link: HTMLAnchorElement) => void]>([
  ['has left with its page', (link) => link.replaceWith()],
  ['leads elsewhere', (link) => { link.href = '/vi/cart'; }],
])('opens the page that was tapped when the link %s by the next frame', async (_, change) => {
  tap({ href: VOUCHERS });
  const link = screen.getByRole<HTMLAnchorElement>('link'), parent = link.parentElement!;
  change(link);
  await nextFrame();
  expect(push).toHaveBeenCalledExactlyOnceWith(VOUCHERS);
  if (!link.isConnected) parent.append(link); // React takes its own element out.
});

it('leaves a tap that was answered alone', async () => {
  tap({ href: '/vi/cart', onClick: (e) => e.preventDefault() });
  await nextFrame();
  expect(push).not.toHaveBeenCalled();
});

it.each<[string, React.ComponentProps<'a'>, MouseEventInit?]>([
  ['a phone number', { href: 'tel:19001234' }],
  ['another site', { href: 'https://zalo.me/1' }],
  ['a new tab', { href: '/vi/cart', target: '_blank' }],
  ['a tap with Cmd held', { href: '/vi/cart' }, { metaKey: true }],
])('leaves %s to the browser', async (_, attributes, click) => {
  expect(tap(attributes, click)).toBe(true);
  await nextFrame();
  expect(push).not.toHaveBeenCalled();
});
