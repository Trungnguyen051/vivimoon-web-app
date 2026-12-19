import Link from 'next/link';
import type { ComponentProps } from 'react';
import { cn } from '@/lib/utils/cn';

/**
 * The rounded marketing CTA used across the homepage (hero, category headers, promo bands) — distinct from the app-chrome `Button`.
 *
 * @summary Rounded marketing link, dark or light.
 */
export function PillLink({
  variant = 'dark', className, ...props
}: ComponentProps<typeof Link> & {
  /** `dark` is a black pill on light bands, `light` a white pill on dark or photographic ones. */
  variant?: 'dark' | 'light'
}) {
  return (
    <Link
      className={cn(
        'inline-flex h-11 w-fit items-center rounded-full px-6 text-body-14 transition-transform hover:-translate-y-px',
        variant === 'dark' ? 'bg-black text-white' : 'bg-white text-black',
        className,
      )}
      {...props}
    />
  );
}
