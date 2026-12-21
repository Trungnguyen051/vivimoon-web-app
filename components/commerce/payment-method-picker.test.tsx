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
});
