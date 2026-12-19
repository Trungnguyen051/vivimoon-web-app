import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOAST_VISIBLE_MS, showToast, useToastStore } from './toast-store';

const state = () => useToastStore.getState();
const shown = () => (state().open ? state().toast : null);

beforeEach(() => {
  vi.useFakeTimers();
  useToastStore.setState({ toast: null, open: false });
});
afterEach(() => vi.useRealTimers());

describe('toast store', () => {
  it('shows a toast with its tone and message from one call', () => {
    showToast('success', 'Đăng nhập thành công');
    expect(shown()).toMatchObject({ tone: 'success', message: 'Đăng nhập thành công' });
  });

  it('leaves after 3 seconds', () => {
    showToast('success', 'Đăng nhập thành công');
    vi.advanceTimersByTime(TOAST_VISIBLE_MS - 1);
    expect(shown()).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(shown()).toBeNull();
  });

  it('shows one toast at a time: a newer one replaces the old and gets its own 3 seconds', () => {
    showToast('success', 'Đăng nhập thành công');
    vi.advanceTimersByTime(TOAST_VISIBLE_MS / 2);
    showToast('error', 'Đăng nhập thất bại');
    expect(shown()).toMatchObject({ tone: 'error', message: 'Đăng nhập thất bại' });
    vi.advanceTimersByTime(TOAST_VISIBLE_MS - 1);
    expect(shown()).toMatchObject({ message: 'Đăng nhập thất bại' });
    vi.advanceTimersByTime(1);
    expect(shown()).toBeNull();
  });

  it('a toast repeated with the same text is a new toast', () => {
    showToast('success', 'Đăng nhập thành công');
    const first = state().toast?.id;
    showToast('success', 'Đăng nhập thành công');
    expect(state().toast?.id).not.toBe(first);
  });

  it('leaves at once when closed, and its old timer does not close the next one early', () => {
    showToast('success', 'Đăng nhập thành công');
    vi.advanceTimersByTime(TOAST_VISIBLE_MS / 2);
    state().dismiss();
    expect(shown()).toBeNull();
    showToast('error', 'Đăng nhập thất bại');
    vi.advanceTimersByTime(TOAST_VISIBLE_MS - 1);
    expect(shown()).toMatchObject({ message: 'Đăng nhập thất bại' });
  });

  it('keeps the text through the exit, then drops it once the exit is over', () => {
    showToast('success', 'Đăng nhập thành công');
    state().dismiss();
    expect(state().toast?.message).toBe('Đăng nhập thành công');
    state().clear();
    expect(state().toast).toBeNull();
  });

  it('an exit that ends after a newer toast arrived does not drop the newer one', () => {
    showToast('success', 'Đăng nhập thành công');
    state().dismiss();
    showToast('error', 'Đăng nhập thất bại');
    state().clear();
    expect(shown()).toMatchObject({ message: 'Đăng nhập thất bại' });
  });
});
