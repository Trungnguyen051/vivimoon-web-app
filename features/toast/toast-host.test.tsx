import { beforeEach, describe, expect, it } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toastRole, toastTones, type ToastTone } from '@/components/ui/toast';
import { showToast, useToastStore } from './toast-store';
import { ToastHost } from './toast-host';

/** The live region a tone's toast speaks through, found by its role and its tone's place in the list. */
const region = (tone: ToastTone) => {
  const sameRole = toastTones.filter((t) => toastRole[t] === toastRole[tone]);
  return screen.getAllByRole(toastRole[tone])[sameRole.indexOf(tone)];
};

beforeEach(() => useToastStore.setState({ toast: null, open: false }));

describe('ToastHost', () => {
  it('has a live region for every tone in the page before any text arrives', () => {
    render(<ToastHost closeLabel="Đóng" />);
    for (const tone of toastTones) expect(region(tone).textContent).toBe('');
    expect(screen.getAllByRole('status')).toHaveLength(toastTones.filter((t) => toastRole[t] === 'status').length);
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it.each(toastTones)('speaks a %s toast through its own region and leaves the others empty', (tone) => {
    render(<ToastHost closeLabel="Đóng" />);
    act(() => showToast(tone, 'Đăng nhập thành công'));
    expect(region(tone)).toHaveTextContent('Đăng nhập thành công');
    for (const other of toastTones.filter((t) => t !== tone)) expect(region(other).textContent).toBe('');
  });

  // The classes are the whole check: jsdom runs no transition, and reduced motion is the global rule's (tests/motion.test.ts).
  it('drops 12px and fades in over base with ease-out when it shows (#310)', () => {
    render(<ToastHost closeLabel="Đóng" />);
    const wrapper = region('success').parentElement!;
    expect(wrapper).toHaveClass('opacity-0', '-translate-y-3');
    act(() => showToast('success', 'Đăng nhập thành công'));
    expect(wrapper).toHaveClass('transition', 'duration-base', 'ease-out');
    expect(wrapper).not.toHaveClass('opacity-0', '-translate-y-3');
  });

  it('announces a success as a status and a failure as an alert', () => {
    render(<ToastHost closeLabel="Đóng" />);
    act(() => showToast('success', 'Đăng nhập thành công'));
    expect(screen.getAllByRole('status').some((el) => el.textContent === 'Đăng nhập thành công')).toBe(true);
    act(() => showToast('error', 'Đăng nhập thất bại'));
    expect(screen.getByRole('alert')).toHaveTextContent('Đăng nhập thất bại');
    expect(screen.queryByText('Đăng nhập thành công')).not.toBeInTheDocument();
  });

  it('closes on its close button and drops the text once its exit ends', async () => {
    render(<ToastHost closeLabel="Đóng" />);
    act(() => showToast('error', 'Đăng nhập thất bại'));
    await userEvent.click(screen.getByRole('button', { name: 'Đóng' }));
    expect(useToastStore.getState().open).toBe(false);
    // The text and its close button fade out together, and leave the page once the fade-out ends.
    expect(screen.getByRole('alert')).toHaveTextContent('Đăng nhập thất bại');
    expect(screen.getByRole('button', { name: 'Đóng' })).toBeInTheDocument();
    fireEvent.transitionEnd(screen.getByRole('alert'));
    expect(screen.getByRole('alert').textContent).toBe('');
    expect(screen.queryByRole('button', { name: 'Đóng' })).not.toBeInTheDocument();
  });
});
