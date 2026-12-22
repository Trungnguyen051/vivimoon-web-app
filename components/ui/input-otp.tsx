'use client';

import * as React from 'react';
import { OTPInput, OTPInputContext } from 'input-otp';
import { cn } from '@/lib/utils/cn';

/**
 * A digit code as one real field under drawn boxes (#447): shadcn's `input-otp` (`base-nova`) in
 * the kit's look. Put one `InputOTPSlot` inside for each of the `maxLength` digits, and name the
 * field with `aria-label`. For any other text use `Input`.
 *
 * @summary The code boxes: one field, one box drawn per digit.
 */
export function InputOTP({ containerClassName, ...props }: React.ComponentProps<typeof OTPInput>) {
  return <OTPInput data-slot="input-otp" containerClassName={cn('flex justify-between lg:w-fit lg:gap-3', containerClassName)} {...props} />;
}

/**
 * One box of `InputOTP`, 56x64 on desktop and 44x52 on mobile: a Neutral/04 outline that darkens
 * to Neutral/01 while it is the box being typed in, with a blinking caret when empty. Its
 * gold ring is kept from the previous boxes so the look does not change (spec #446); Figma draws
 * none. Hidden from screen readers, which read the field's value instead.
 *
 * @summary One drawn digit box of `InputOTP`.
 */
export function InputOTPSlot({ index }: {
  /** The digit this box draws, from 0. */
  index: number;
}) {
  const { char, hasFakeCaret, isActive } = React.useContext(OTPInputContext).slots[index] ?? {};

  return (
    <div
      aria-hidden
      data-slot="input-otp-slot"
      data-active={isActive}
      className="relative flex h-13 w-11 items-center justify-center rounded-2xl border border-neutral-4 text-body-18 text-neutral-1 transition-colors data-[active=true]:border-neutral-1 data-[active=true]:ring-3 data-[active=true]:ring-ring/50 lg:h-16 lg:w-14"
    >
      {/* 1px down: flex centring puts the digit 1px higher than a text field does, and the look is a text field's. */}
      <span className="relative top-px">{char}</span>
      {hasFakeCaret ? <span className="pointer-events-none absolute h-5 w-px animate-caret-blink bg-neutral-1" /> : null}
    </div>
  );
}
