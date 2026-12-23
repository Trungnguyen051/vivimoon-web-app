import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PaymentMethodPicker } from './payment-method-picker';
import { paymentMethods } from '@/lib/payments/methods';
import { getDictionary } from '@/lib/i18n/dictionaries';

const dict = getDictionary('vi');

describe('PaymentMethodPicker', () => {
  it('offers COD, QR and MoMo as radio cards, none picked at first (ADR-0025)', () => {
    render(<PaymentMethodPicker value={undefined} onChange={() => {}} dict={dict} />);
    const radios = screen.getAllByRole('radio');
    expect(radios).toHaveLength(paymentMethods.length);
    radios.forEach((r) => expect(r).not.toBeChecked());
    expect(screen.getByRole('radio', { name: /COD/ })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Quét QR thanh toán' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Ví điện tử Momo' })).toBeInTheDocument();
  });

  it('renders a fourth option when the config grows, with no component change', () => {
    const stub = [...paymentMethods, { type: 'momo' as unknown as (typeof paymentMethods)[number]['type'] }];
    render(<PaymentMethodPicker value={undefined} onChange={() => {}} dict={dict} methods={stub} />);
    expect(screen.getAllByRole('radio')).toHaveLength(4);
  });

  it('emits the chosen method on select', async () => {
    const onChange = vi.fn();
    render(<PaymentMethodPicker value={undefined} onChange={onChange} dict={dict} />);
    await userEvent.click(screen.getByRole('radio', { name: /COD/ }));
    expect(onChange).toHaveBeenCalledWith('cod');
  });

  it('checks the selected method only', () => {
    render(<PaymentMethodPicker value="ewallet" onChange={() => {}} dict={dict} />);
    expect(screen.getByRole('radio', { name: /Momo/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Quét QR/ })).not.toBeChecked();
  });

  it('shows its error under the options, and draws no hint or remembered tag', () => {
    render(<PaymentMethodPicker value={undefined} onChange={() => {}} dict={dict} error="Vui lòng chọn phương thức thanh toán" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Vui lòng chọn phương thức thanh toán');
    expect(screen.queryByText('Đã chọn sẵn theo lần mua trước')).not.toBeInTheDocument();
  });

  // The error is the group's description, so a screen reader reads it again on the way back to the options (#451).
  it('links its error to the options, says it in one alert, and drops the link with the error', () => {
    const error = 'Vui lòng chọn phương thức thanh toán';
    const { rerender } = render(<PaymentMethodPicker value={undefined} onChange={() => {}} dict={dict} error={error} />);
    const group = screen.getByRole('radiogroup', { name: dict.checkout.payment.title });
    expect(group).toHaveAccessibleDescription(error);
    expect(group).toBeInvalid();
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    rerender(<PaymentMethodPicker value="cod" onChange={() => {}} dict={dict} />);
    expect(group).not.toHaveAccessibleDescription();
    expect(group).toBeValid();
  });

  it('is one Tab stop: arrow keys move and pick, round the ends', async () => {
    const onChange = vi.fn();
    render(<><PaymentMethodPicker value={undefined} onChange={onChange} dict={dict} /><button type="button">after</button></>);
    const radios = screen.getAllByRole('radio');
    await userEvent.tab();
    expect(radios[0]).toHaveFocus();
    expect(onChange).not.toHaveBeenCalled();
    await userEvent.keyboard('{ArrowDown}');
    expect(radios[1]).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith(paymentMethods[1].type);
    await userEvent.keyboard('{ArrowUp}{ArrowUp}');
    expect(radios.at(-1)).toHaveFocus();
    expect(onChange).toHaveBeenLastCalledWith(paymentMethods.at(-1)!.type);
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'after' })).toHaveFocus();
  });
});
