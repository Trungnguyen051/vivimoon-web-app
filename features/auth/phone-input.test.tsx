import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PhoneInput } from './phone-input';

function Box() {
  const [phone, setPhone] = useState('');
  return <PhoneInput aria-label="phone" value={phone} onValueChange={setPhone} />;
}
const typed = async (keys: string) => {
  render(<Box />);
  await userEvent.type(screen.getByLabelText('phone'), keys);
  return screen.getByLabelText<HTMLInputElement>('phone').value;
};

/** Pasting is `tests/phone-boxes.test.tsx`; here each key is its own edit. */
describe('PhoneInput, key by key', () => {
  it.each(['0980853549', '+84980853549', '+84 980 853 549', '84980853549', '+84 0980853549', '0084980853549', '0084 0980 853 549'])('writes %s as the local number', async (keys) => {
    expect(await typed(keys)).toBe('0980 853 549');
  });

  it('keeps every digit of a number whose own 0 is still missing: 084 is a real prefix', async () => {
    expect(await typed('841234567')).toBe('8412 345 67');
  });

  it('takes a +84 typed in front of a number that already stands there', async () => {
    await typed('0980853549');
    const box = screen.getByLabelText<HTMLInputElement>('phone');
    box.setSelectionRange(0, 0);
    for (const key of '+84') {
      await userEvent.keyboard(key);
      // The box puts the caret back in the next frame.
      await new Promise(requestAnimationFrame);
    }
    expect(box.value).toBe('0980 853 549');
  });

  it('takes no digit past the tenth', async () => {
    expect(await typed('09808535491')).toBe('0980 853 549');
  });
});
