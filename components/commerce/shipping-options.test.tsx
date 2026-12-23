import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ShippingOptions } from './shipping-options';
import { shippingOptionLabels } from '@/content/mock';
import { getDictionary } from '@/lib/i18n/dictionaries';

const dict = getDictionary('vi');
const options = shippingOptionLabels.vi;

describe('ShippingOptions', () => {
  it('draws one radio per option with its label, none picked at first', () => {
    render(<ShippingOptions options={options} value={undefined} onChange={() => {}} dict={dict} />);
    for (const o of options) expect(screen.getByRole('radio', { name: o.label })).not.toBeChecked();
  });

  it('emits the id of the picked option and checks it', async () => {
    const onChange = vi.fn();
    const { rerender } = render(<ShippingOptions options={options} value={undefined} onChange={onChange} dict={dict} />);
    await userEvent.click(screen.getByRole('radio', { name: options[1].label }));
    expect(onChange).toHaveBeenCalledWith(options[1].id);
    rerender(<ShippingOptions options={options} value={options[1].id} onChange={onChange} dict={dict} />);
    expect(screen.getByRole('radio', { name: options[1].label })).toBeChecked();
  });

  it('shows its error under the options', () => {
    render(<ShippingOptions options={options} value={undefined} onChange={() => {}} dict={dict} error="Vui lòng chọn phương thức vận chuyển" />);
    expect(screen.getByRole('alert')).toHaveTextContent('Vui lòng chọn phương thức vận chuyển');
    // Read again on the way back to the options (#451).
    expect(screen.getByRole('radiogroup', { name: dict.checkout.shipping.title })).toHaveAccessibleDescription('Vui lòng chọn phương thức vận chuyển');
  });
});
