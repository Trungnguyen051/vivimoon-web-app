'use client';
import { PHONE_DIGITS, phoneKey } from '@/lib/api/schemas/auth';
import { formatPhone } from '@/lib/utils/format';
import { Input } from '@/components/ui/input';

/** The phone as typed, kept to its digits and at most `PHONE_DIGITS`; one begun with a country code (84, 0084) keeps that many more, until it is whole and `phoneKey` turns the code into its 0. */
export const digitsOf = (value: string) => {
  const digits = phoneKey(value.replace(/\D/g, ''));
  // The 8 alone counts: the 84 may be typed in front of a number that already stands there.
  const code = digits.startsWith('8') ? 2 : digits.startsWith('00') ? 4 : 0;
  return digits.slice(0, PHONE_DIGITS + code);
};

/** Where the caret goes in `text` to sit just after its `count`th digit. */
function afterDigit(text: string, count: number): number {
  for (let i = 0, seen = 0; i < text.length; i++) {
    if (seen === count) return i;
    if (/\d/.test(text[i])) seen++;
  }
  return text.length;
}

/**
 * @summary The pop-up's phone field: the number keypad, digits only, grouped as the frames write it ("0938 123 123"); for any other phone field use the kit `Input`.
 *
 * Holds digits, at most `PHONE_DIGITS` (more while a country code is typed), and shows them grouped. Grouping re-renders the text,
 * so the caret is put back after the same digit and editing inside the number keeps its place.
 */
export function PhoneInput({
  value,
  onValueChange,
  ...props
}: Omit<React.ComponentProps<'input'>, 'value' | 'onChange' | 'type'> & {
  /** The digits, without the grouping spaces. */
  value: string;
  /** Called with the digits after every edit. */
  onValueChange: (digits: string) => void;
}) {
  return (
    <Input
      type="tel"
      inputMode="numeric"
      autoComplete="tel-national"
      {...props}
      value={formatPhone(value)}
      onChange={(event) => {
        const input = event.target;
        const digitsBefore = digitsOf(input.value.slice(0, input.selectionStart ?? input.value.length)).length;
        onValueChange(digitsOf(input.value));
        requestAnimationFrame(() => {
          const at = afterDigit(input.value, digitsBefore);
          input.setSelectionRange(at, at);
        });
      }}
    />
  );
}
