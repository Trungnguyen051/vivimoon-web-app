import { describe, it, expect } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { OrderStatusTimeline } from './order-status-timeline';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { locales } from '@/lib/i18n/config';
import { DISPLAY_STATUS } from '@/lib/orders/display-status';
import { ORDER_STATUSES } from '@/lib/orders/statuses';

/** The order statuses that draw steps; a cancelled or returned order draws none. */
const OPEN = ORDER_STATUSES.filter((status) => !['cancelled', 'returned'].includes(DISPLAY_STATUS[status]));

/** Each step's text and state, from the list. */
const steps = () => within(screen.getByRole('list')).getAllByRole('listitem').map((li) => ({ label: li.textContent, state: li.dataset.state }));

describe('OrderStatusTimeline', () => {
  it.each(locales)('has the four display statuses in order, once each, in %s', (locale) => {
    const dict = getDictionary(locale);
    render(<OrderStatusTimeline status="packed" dict={dict} />);
    const d = dict.orders.display;
    expect(steps().map((s) => s.label)).toEqual([d.pending, d.packing, d.shipping, d.delivered]);
  });

  it('writes the Vietnamese steps as the designer listed them', () => {
    render(<OrderStatusTimeline status="packed" dict={getDictionary('vi')} />);
    expect(steps().map((s) => s.label)).toEqual(['Chờ xác nhận', 'Đang đóng gói', 'Đang giao', 'Đã giao']);
  });

  it.each(OPEN)('marks the steps before a %s order done, its own current and the rest upcoming', (status) => {
    render(<OrderStatusTimeline status={status} dict={getDictionary('vi')} />);
    const current = ['pending', 'packing', 'shipping', 'delivered'].indexOf(DISPLAY_STATUS[status]);
    expect(steps().map((s) => s.state)).toEqual(['done', 'done', 'done', 'current'].slice(0, current).concat('current', ['upcoming', 'upcoming', 'upcoming'].slice(0, 3 - current)));
    expect(screen.getByRole('listitem', { current: 'step' })).toBe(screen.getAllByRole('listitem')[current]);
  });

  it('draws a tick on every done step and none elsewhere', () => {
    const { container } = render(<OrderStatusTimeline status="shipped" dict={getDictionary('vi')} />);
    const ticked = [...container.querySelectorAll('li')].map((li) => li.querySelector('svg') !== null);
    expect(ticked).toEqual([true, true, false, false]);
  });

  it.each(['cancelled', 'returned'] as const)('draws nothing for a %s order', (status) => {
    const { container } = render(<OrderStatusTimeline status={status} dict={getDictionary('vi')} />);
    expect(container).toBeEmptyDOMElement();
  });
});
