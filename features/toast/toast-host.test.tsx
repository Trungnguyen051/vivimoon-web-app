import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { toastTones, toastRole } from '@/components/ui/toast';
import { TOAST_VISIBLE_MS, showToast } from './toast-store';
import { ToastHost } from './toast-host';

// Where the stack sits, how wide a toast is and how toasts stack need layout: the Shell/ToastHost stories prove them in a browser.
// Swipe and the motion itself have no automated test.
const host = () => render(<ToastHost label="Thông báo" closeLabel="Đóng" />);
const region = () => screen.getByRole('region', { name: 'Thông báo' });
/** The toasts in the stack, top first. */
const stack = () => [...region().querySelectorAll<HTMLElement>(':scope > [role="group"]')];
const messages = () => stack().map((toast) => toast.textContent);
const later = (ms: number) => act(() => vi.advanceTimersByTime(ms));

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('ToastHost', () => {
  it('has its live region in the page before any toast arrives', () => {
    host();
    expect(region()).toHaveAttribute('aria-live', 'polite');
    expect(stack()).toEqual([]);
  });

  it.each(toastTones)('shows a %s toast with its text and a named close button, urgent only for an alert tone', (tone) => {
    host();
    act(() => showToast(tone, 'Đăng nhập thành công'));
    expect(messages()).toEqual(['Đăng nhập thành công']);
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeInTheDocument();
    // An urgent toast is read by its alert copy, so the polite region leaves its box alone, without hiding the focusable box.
    expect(stack()[0].getAttribute('aria-live')).toBe(toastRole[tone] === 'alert' ? 'off' : null);
    expect(stack()[0]).not.toHaveAttribute('aria-hidden');
    if (toastRole[tone] === 'alert') expect(screen.getByRole('alert')).toHaveTextContent('Đăng nhập thành công');
    else expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('keeps every toast, newest on top, each for its own 3 seconds', () => {
    host();
    act(() => showToast('success', 'first'));
    later(TOAST_VISIBLE_MS / 2);
    act(() => showToast('success', 'second'));
    expect(messages()).toEqual(['second', 'first']);
    later(TOAST_VISIBLE_MS / 2);
    expect(messages()).toEqual(['second']);
    later(TOAST_VISIBLE_MS / 2);
    expect(messages()).toEqual([]);
  });

  it('shows three at most: the oldest leaves the stack for a fourth', () => {
    host();
    for (const message of ['first', 'second', 'third', 'fourth']) act(() => showToast('neutral', message));
    expect(stack().filter((toast) => !toast.hasAttribute('data-limited')).map((toast) => toast.textContent)).toEqual(['fourth', 'third', 'second']);
  });

  it('holds a toast while the pointer is on it and lets it leave after', () => {
    host();
    act(() => showToast('success', 'first'));
    fireEvent.mouseEnter(stack()[0]);
    later(TOAST_VISIBLE_MS * 2);
    expect(messages()).toEqual(['first']);
    fireEvent.mouseLeave(stack()[0]);
    later(TOAST_VISIBLE_MS);
    expect(messages()).toEqual([]);
  });

  // As a browser orders a finger: pointer down and up, then (for a tap) the imitated mouse events and the click.
  it.each(['swipe', 'tap'])('starts the timer again after a finger\'s %s', (gesture) => {
    host();
    act(() => showToast('success', 'first'));
    const toast = stack()[0];
    const finger = (type: string) => fireEvent(toast, Object.assign(new MouseEvent(type, { bubbles: true }), { pointerType: 'touch' }));
    finger('pointerdown');
    if (gesture === 'swipe') fireEvent.mouseEnter(toast);
    finger('pointerup');
    if (gesture === 'tap') {
      fireEvent.mouseEnter(toast);
      fireEvent.click(toast);
      // Base UI calls any click in jsdom a keyboard focus, which pauses by itself; a browser does not.
      fireEvent.blur(toast);
    }
    later(TOAST_VISIBLE_MS);
    expect(messages()).toEqual([]);
  });

  // The classes are the whole check: jsdom runs no transition, and reduced motion is the global rule's (tests/motion.test.ts).
  it('drops 12px and fades in over base, and fades out over fast (#310)', () => {
    host();
    act(() => showToast('success', 'first'));
    expect(stack()[0]).toHaveClass(
      'duration-base', 'ease-out', 'data-starting-style:-translate-y-3', 'data-starting-style:opacity-0',
      'data-ending-style:opacity-0', 'data-ending-style:duration-fast', 'data-ending-style:ease-in-out',
    );
  });

  it('closes only the toast whose button is pressed', () => {
    host();
    act(() => showToast('success', 'first'));
    act(() => showToast('success', 'second'));
    fireEvent.click(screen.getAllByRole('button', { name: 'Đóng' })[0]);
    later(0);
    expect(messages()).toEqual(['first']);
  });
});
