import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { lastToast, resetToasts } from '@/tests/toasts';
import { CANCEL_NOTE_MAX, CANCEL_REASONS, type Order } from '@/lib/api/schemas/orders';
import { locales, type Locale } from '@/lib/i18n/config';
import { paymentMethodTypeSchema } from '@/lib/api/schemas/payments';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { requests, stubOrderApi } from '@/tests/support/order-api';
import { CancelOrderDialog, RefreshAfterActions, cancelRequestOf, resetAnsweredActions, useLiveOrder } from './cancel-order-dialog';

const refreshMock = vi.hoisted(() => vi.fn());
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: refreshMock }) }));

const ORDER = { id: 'order-seed-1', code: 'VVM-SEED0001', payment: { method: 'qr', status: 'paid' } } as const;

function Harness({ onCancelled, locale = 'vi' }: { onCancelled: (order: Order) => void; locale?: Locale }) {
  const [open, setOpen] = useState(true);
  const dict = getDictionary(locale);
  return <CancelOrderDialog order={ORDER} open={open} onOpenChange={setOpen} onCancelled={onCancelled} dict={dict.orders.cancel} closeLabel={dict.common.close} />;
}

const open = (locale: Locale = 'vi') => {
  const onCancelled = vi.fn();
  render(<Harness onCancelled={onCancelled} locale={locale} />);
  return { onCancelled, dialog: () => within(screen.getByRole('dialog')) };
};

beforeEach(() => resetToasts());
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('CancelOrderDialog', () => {
  it.each(locales)('asks for one of the five reasons, in the drawn order, the first picked, in %s', (locale) => {
    const t = getDictionary(locale).orders.cancel;
    const { dialog } = open(locale);
    expect(screen.getByRole('dialog', { name: fill(t.title, { code: ORDER.code }) })).toBeInTheDocument();
    expect(dialog().getByText(t.intro)).toBeInTheDocument();
    const radios = dialog().getAllByRole('radio');
    expect(radios.map((r) => r.closest('label')?.textContent)).toEqual(CANCEL_REASONS.map((r) => t.reasons[r]));
    expect(radios.map((r) => r.getAttribute('aria-checked') === 'true')).toEqual(CANCEL_REASONS.map((_, i) => i === 0));
    expect(dialog().getByText(t.refund)).toBeInTheDocument();
    expect(dialog().getByRole('button', { name: t.keep })).toBeInTheDocument();
    expect(dialog().getByRole('button', { name: t.confirm })).toBeInTheDocument();
  });

  it.each(paymentMethodTypeSchema.options)('says how a refund works unless the order is paid in cash at the door (%s)', (method) => {
    const dict = getDictionary('vi');
    render(<CancelOrderDialog order={{ ...ORDER, payment: { method, status: 'pending' } }} open onOpenChange={() => {}} onCancelled={() => {}} dict={dict.orders.cancel} closeLabel={dict.common.close} />);
    expect(screen.queryByText(dict.orders.cancel.refund) !== null).toBe(method !== 'cod');
  });

  it.each(CANCEL_REASONS)('sends the reason %s to the cancel route and hands the cancelled order back', async (reason) => {
    const t = getDictionary('vi').orders.cancel;
    const fetchMock = stubOrderApi();
    const { onCancelled, dialog } = open();
    await userEvent.click(dialog().getByRole('radio', { name: t.reasons[reason] }));
    if (reason === 'other') await userEvent.type(dialog().getByRole('textbox', { name: t.noteLabel }), '  Không còn nhu cầu ');
    await userEvent.click(dialog().getByRole('button', { name: t.confirm }));
    await vi.waitFor(() => expect(onCancelled).toHaveBeenCalledTimes(1));
    expect(requests(fetchMock)).toEqual([[`/api/orders/${ORDER.id}/cancel`, reason === 'other' ? { reason, note: 'Không còn nhu cầu' } : { reason }]]);
    expect(onCancelled.mock.calls[0][0]).toMatchObject({ id: ORDER.id, status: 'cancelled', actions: ['buy-again'] });
  });

  it('closes, and shows the neutral toast "Đã huỷ đơn hàng #{code}", once the cancel is answered', async () => {
    const t = getDictionary('vi').orders.cancel;
    stubOrderApi();
    const { dialog } = open();
    await userEvent.click(dialog().getByRole('button', { name: t.confirm }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(lastToast()).toMatchObject({ tone: 'neutral', message: fill(t.done, { code: ORDER.code }) });
  });

  it('"Bỏ qua" closes the pop-up and cancels nothing', async () => {
    const t = getDictionary('vi').orders.cancel;
    const fetchMock = stubOrderApi();
    const { onCancelled, dialog } = open();
    await userEvent.click(dialog().getByRole('button', { name: t.keep }));
    await vi.waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onCancelled).not.toHaveBeenCalled();
    expect(lastToast()).toBeUndefined();
  });

  describe('"Lý do khác"', () => {
    it('picked by pointer, puts the cursor in the note box', async () => {
      const t = getDictionary('vi').orders.cancel;
      const { dialog } = open();
      await userEvent.click(dialog().getByRole('radio', { name: t.reasons.other }));
      expect(dialog().getByRole('textbox', { name: t.noteLabel })).toHaveFocus();
    });

    // A keyboard user arrowing through the reasons must stay in the radio group, free to arrow back; Tab then goes to the note.
    it('picked with the arrow keys, keeps focus on the radio, and Tab moves it to the note box', async () => {
      const t = getDictionary('vi').orders.cancel;
      const { dialog } = open();
      const radios = dialog().getAllByRole('radio');
      // The pop-up puts focus on the picked reason as it opens; start from the reason above "Lý do khác" after that.
      await vi.waitFor(() => expect(radios[0]).toHaveFocus());
      act(() => radios[CANCEL_REASONS.length - 2].focus());
      await userEvent.keyboard('{ArrowDown}');
      const other = dialog().getByRole('radio', { name: t.reasons.other });
      expect(other).toBeChecked();
      expect(other).toHaveFocus();
      const note = dialog().getByRole('textbox', { name: t.noteLabel });
      expect(note).not.toHaveFocus();
      await userEvent.keyboard('{ArrowUp}');
      expect(radios[CANCEL_REASONS.length - 2]).toHaveFocus();
      expect(radios[CANCEL_REASONS.length - 2]).toBeChecked();
      await userEvent.keyboard('{ArrowDown}');
      await userEvent.tab();
      expect(dialog().getByRole('textbox', { name: t.noteLabel })).toHaveFocus();
    });

    it.each(locales)('shows a note box with its placeholder and a counter only while it is picked, in %s', async (locale) => {
      const t = getDictionary(locale).orders.cancel;
      const { dialog } = open(locale);
      expect(dialog().queryByRole('textbox')).not.toBeInTheDocument();
      await userEvent.click(dialog().getByRole('radio', { name: t.reasons.other }));
      const note = dialog().getByRole('textbox', { name: t.noteLabel });
      expect(note).toHaveAttribute('placeholder', t.notePlaceholder);
      expect(note).toHaveAttribute('maxlength', String(CANCEL_NOTE_MAX));
      expect(dialog().getByText(fill(t.noteCount, { count: 0, max: CANCEL_NOTE_MAX }))).toBeInTheDocument();
      await userEvent.type(note, 'abc');
      expect(dialog().getByText(fill(t.noteCount, { count: 3, max: CANCEL_NOTE_MAX }))).toBeInTheDocument();
      await userEvent.click(dialog().getByRole('radio', { name: t.reasons['duplicate'] }));
      expect(dialog().queryByRole('textbox')).not.toBeInTheDocument();
    });

    it.each(['', '   '])('is required: a note of %j sends nothing and says "Vui lòng nhập thông tin" under the box', async (typed) => {
      const t = getDictionary('vi').orders.cancel;
      const fetchMock = stubOrderApi();
      const { onCancelled, dialog } = open();
      await userEvent.click(dialog().getByRole('radio', { name: t.reasons.other }));
      const note = dialog().getByRole('textbox', { name: t.noteLabel });
      if (typed) await userEvent.type(note, typed);
      await userEvent.click(dialog().getByRole('button', { name: t.confirm }));
      expect(await dialog().findByText(t.noteRequired)).toHaveAttribute('role', 'alert');
      expect(note).toBeInvalid();
      expect(note).toHaveFocus();
      expect(fetchMock).not.toHaveBeenCalled();
      expect(onCancelled).not.toHaveBeenCalled();
      await userEvent.type(note, 'x');
      expect(dialog().queryByText(t.noteRequired)).not.toBeInTheDocument();
    });

    it('holds at most 200 characters', async () => {
      const t = getDictionary('vi').orders.cancel;
      const { dialog } = open();
      await userEvent.click(dialog().getByRole('radio', { name: t.reasons.other }));
      const note = dialog().getByRole('textbox', { name: t.noteLabel });
      fireEvent.change(note, { target: { value: 'a'.repeat(CANCEL_NOTE_MAX) } });
      await userEvent.type(note, 'b');
      expect(note).toHaveValue('a'.repeat(CANCEL_NOTE_MAX));
    });

    it('sends no note with another reason, though one was typed first', async () => {
      const t = getDictionary('vi').orders.cancel;
      const fetchMock = stubOrderApi();
      const { onCancelled, dialog } = open();
      await userEvent.click(dialog().getByRole('radio', { name: t.reasons.other }));
      await userEvent.type(dialog().getByRole('textbox', { name: t.noteLabel }), 'typed');
      await userEvent.click(dialog().getByRole('radio', { name: t.reasons['better-price'] }));
      await userEvent.click(dialog().getByRole('button', { name: t.confirm }));
      await vi.waitFor(() => expect(onCancelled).toHaveBeenCalled());
      expect(requests(fetchMock)[0][1]).toEqual({ reason: 'better-price' });
    });
  });

  describe('a refusal', () => {
    // One case per code the pop-up words; any other code reads as the general line.
    it.each([['conflict', 'conflict'], ['not_found', 'not_found'], ['internal', 'failed'], ['upstream_unavailable', 'failed']] as const)(
      'for %s shows a red line in the pop-up, keeps the order and the pop-up, and shows no toast', async (code, line) => {
        const t = getDictionary('vi').orders.cancel;
        stubOrderApi(() => ({ ok: false, error: { code, message: 'x' } }));
        const { onCancelled, dialog } = open();
        await userEvent.click(dialog().getByRole('button', { name: t.confirm }));
        expect(await dialog().findByText(t.errors[line])).toHaveAttribute('role', 'alert');
        expect(onCancelled).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(lastToast()).toBeUndefined();
        expect(dialog().getByRole('button', { name: t.confirm })).toBeEnabled();
      },
    );

    it('is taken away by the next try', async () => {
      const t = getDictionary('vi').orders.cancel;
      let refuse = true;
      stubOrderApi(() => (refuse ? { ok: false, error: { code: 'internal', message: 'x' } } : undefined));
      const { onCancelled, dialog } = open();
      await userEvent.click(dialog().getByRole('button', { name: t.confirm }));
      await dialog().findByText(t.errors.failed);
      refuse = false;
      await userEvent.click(dialog().getByRole('button', { name: t.confirm }));
      await vi.waitFor(() => expect(onCancelled).toHaveBeenCalledTimes(1));
    });
  });

  // CODING_STANDARDS: a submit handler guards against a double submit with a synchronous ref, so two submits in one tick send one request.
  it('sends one request for two submits in the same tick', async () => {
    const t = getDictionary('vi').orders.cancel;
    let release!: () => void;
    const held = new Promise<void>((resolve) => { release = resolve; });
    const fetchMock = stubOrderApi(async () => { await held; return undefined; });
    const { onCancelled, dialog } = open();
    const form = dialog().getByRole('button', { name: t.confirm }).closest('form')!;
    act(() => { fireEvent.submit(form); fireEvent.submit(form); });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(dialog().getByRole('button', { name: t.confirm })).toBeDisabled();
    release();
    await vi.waitFor(() => expect(onCancelled).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});

describe('cancelRequestOf', () => {
  it.each(CANCEL_REASONS.filter((r) => r !== 'other'))('is just the reason for %s, whatever the note holds', (reason) => {
    expect(cancelRequestOf(reason, 'ignored')).toEqual({ reason });
  });
  it('carries the trimmed note for "other", and is null for a blank one', () => {
    expect(cancelRequestOf('other', '  hết nhu cầu ')).toEqual({ reason: 'other', note: 'hết nhu cầu' });
    expect(cancelRequestOf('other', ' \n ')).toBeNull();
  });
});

// Read-side guard, client side: Back and Forward bring the order list and detail from the client's cache, as they were before an action.
describe('RefreshAfterActions', () => {
  const refresh = refreshMock;
  beforeEach(() => { refresh.mockClear(); resetAnsweredActions(); });

  function mountAfterAnswer(answer: boolean) {
    const Live = () => {
      const [, setOrder] = useLiveOrder({ id: 'o1' });
      return <button onClick={() => setOrder({ id: 'o1' })}>answer</button>;
    };
    return { Live, answer };
  }

  it('does not refresh a page when no action was answered since the page loaded', () => {
    render(<RefreshAfterActions />);
    expect(refresh).not.toHaveBeenCalled();
  });

  it('does not refresh the page where the action happened: it shows the answer already', async () => {
    const { Live } = mountAfterAnswer(true);
    render(<><RefreshAfterActions /><Live /></>);
    await userEvent.click(screen.getByRole('button', { name: 'answer' }));
    expect(refresh).not.toHaveBeenCalled();
  });

  it('refreshes once a list or detail that mounts after an action was answered (Back to a page cached before it)', async () => {
    const { Live } = mountAfterAnswer(true);
    const first = render(<Live />);
    await userEvent.click(screen.getByRole('button', { name: 'answer' }));
    first.unmount();
    render(<RefreshAfterActions />);
    expect(refresh).toHaveBeenCalledTimes(1);
  });
});

describe('CancelOrderDialog: the note error', () => {
  it('is gone when another reason is picked, so "Lý do khác" opens clean again', async () => {
    const t = getDictionary('vi').orders.cancel;
    const { dialog } = open();
    const user = userEvent.setup();
    await user.click(dialog().getByRole('radio', { name: t.reasons.other }));
    await user.click(dialog().getByRole('button', { name: t.confirm }));
    expect(await dialog().findByText(t.noteRequired)).toBeInTheDocument();
    await user.click(dialog().getByRole('radio', { name: t.reasons.duplicate }));
    await user.click(dialog().getByRole('radio', { name: t.reasons.other }));
    expect(dialog().queryByText(t.noteRequired)).not.toBeInTheDocument();
  });
});
