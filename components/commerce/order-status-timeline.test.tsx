import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { OrderStatusTimeline } from './order-status-timeline';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales } from '@/lib/i18n/config';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { ORDER_STATUSES } from '@/lib/orders/statuses';

/** Each step's text and state, from the list. */
const steps = () => within(screen.getByRole('list')).getAllByRole('listitem').map((li) => ({ label: li.textContent, state: li.dataset.state }));

describe('OrderStatusTimeline', () => {
  it.each(locales)('has the four steps, the display statuses in order, the last also read "Đã nhận" for desktop, in %s', (locale) => {
    const dict = getDictionary(locale);
    render(<OrderStatusTimeline place="detail" status="packed" dict={dict} />);
    const d = dict.orders.display;
    expect(steps().map((s) => s.label)).toEqual([d.pending, d.packing, d.shipping, `${d.delivered}${dict.orderDetail.receivedStep}`]);
  });

  it.each(ORDER_STATUSES.filter((s) => !['cancelled', 'returned'].includes(s)))('marks the steps before a %s order done, its own current and the rest upcoming', (status) => {
    render(<OrderStatusTimeline place="detail" status={status} dict={getDictionary('vi')} />);
    const current = ['pending', 'packing', 'shipping', 'delivered'].indexOf(DISPLAY_STATUS[status]);
    expect(steps().map((s) => s.state)).toEqual(['done', 'done', 'done', 'current'].slice(0, current).concat('current', ['upcoming', 'upcoming', 'upcoming'].slice(0, 3 - current)));
    expect(screen.getByRole('listitem', { current: 'step' })).toBe(screen.getAllByRole('listitem')[current]);
  });

  it('draws a tick on every done step and none elsewhere', () => {
    const { container } = render(<OrderStatusTimeline place="detail" status="shipped" dict={getDictionary('vi')} />);
    const ticked = [...container.querySelectorAll('li')].map((li) => li.querySelector('svg') !== null);
    expect(ticked).toEqual([true, true, false, false]);
  });

  it.each(['cancelled', 'returned'] as const)('draws nothing for a %s order', (status) => {
    const { container } = render(<OrderStatusTimeline place="detail" status={status} dict={getDictionary('vi')} />);
    expect(container).toBeEmptyDOMElement();
  });
});

/** The steps one width shows, by the visible words a class hides at the other: what a screen reader hears there (`display: none` is not read). */
const shownAt = (width: 'phone' | 'desktop') => {
  const hides = width === 'phone' ? 'max-lg:hidden' : 'lg:hidden';
  return within(screen.getByRole('list')).getAllByRole('listitem').filter((li) => !li.classList.contains(hides)).map((li) => {
    const copy = li.cloneNode(true) as HTMLElement;
    copy.querySelectorAll(`.${hides.replace(':', '\\:')}`).forEach((el) => el.remove());
    return { label: copy.textContent, state: li.dataset.state };
  });
};

describe('OrderStatusTimeline on the tracking result', () => {
  const OPEN = ORDER_STATUSES.filter((s) => !['cancelled', 'returned'].includes(s));

  it.each(locales)('has four steps on desktop and five on a phone, in the words of each frame, in %s', (locale) => {
    const dict = getDictionary(locale);
    const { pending, packing, shipping, delivered } = dict.orders.display;
    const { placedStep, paidStep, receivedStep } = dict.orderDetail;
    render(<OrderStatusTimeline place="tracking" status="packed" paid dict={dict} />);
    expect(shownAt('desktop').map((s) => s.label)).toEqual([pending, packing, shipping, delivered]);
    expect(shownAt('phone').map((s) => s.label)).toEqual([placedStep, paidStep, packing, shipping, receivedStep]);
  });

  it('writes the Vietnamese steps as the frames do', () => {
    render(<OrderStatusTimeline place="tracking" status="packed" paid dict={getDictionary('vi')} />);
    expect(shownAt('desktop').map((s) => s.label)).toEqual(['Chờ xác nhận', 'Đang đóng gói', 'Đang giao', 'Đã giao']);
    expect(shownAt('phone').map((s) => s.label)).toEqual(['Đã đặt hàng', 'Đã thanh toán', 'Đang đóng gói', 'Đang giao', 'Đã nhận']);
  });

  it.each(OPEN.flatMap((status) => [true, false, undefined].map((paid) => ({ status, paid }))))(
    'ticks "Đã thanh toán" of a $status order only when it is paid ($paid), and the other steps by its status',
    ({ status, paid }) => {
      const dict = getDictionary('vi');
      render(<OrderStatusTimeline place="tracking" status={status} paid={paid} dict={dict} />);
      const byStatus: Record<string, string[]> = {
        pending: ['current', 'upcoming', 'upcoming', 'upcoming'],
        packing: ['done', 'current', 'upcoming', 'upcoming'],
        shipping: ['done', 'done', 'current', 'upcoming'],
        delivered: ['done', 'done', 'done', 'current'],
      };
      const rest = byStatus[DISPLAY_STATUS[status]];
      expect(shownAt('desktop').map((s) => s.state)).toEqual(rest);
      expect(shownAt('phone').map((s) => s.state)).toEqual([rest[0], paid ? 'done' : 'upcoming', ...rest.slice(1)]);
      const paidStep = screen.getByText(dict.orderDetail.paidStep).closest('li')!;
      expect(paidStep.querySelector('svg') !== null).toBe(paid === true);
      // The tick is drawn, not read: a screen reader is told when the step is still open.
      expect(within(paidStep).queryByText(dict.orderDetail.paidStepOpen, { exact: false }) === null).toBe(paid === true);
    },
  );

  it.each(['cancelled', 'returned'] as const)('draws nothing for a %s order, paid or not', (status) => {
    const { container } = render(<OrderStatusTimeline place="tracking" status={status} paid dict={getDictionary('vi')} />);
    expect(container).toBeEmptyDOMElement();
  });
});
