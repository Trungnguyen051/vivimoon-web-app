import { describe, it, expect } from 'vitest';
import { cn } from './cn';

/**
 * The kit's text styles and shadows (#270) are custom names tailwind-merge has never heard
 * of. Unregistered, it files `text-title-32` with the text colours and drops it the moment
 * a colour follows — the heading silently loses its font and size.
 */
describe('cn with the kit tokens', () => {
  it('keeps a text style next to a text colour', () => {
    expect(cn('text-title-32', 'text-primary-4')).toBe('text-title-32 text-primary-4');
  });

  it('lets a later text style replace an earlier one', () => {
    expect(cn('text-body-14', 'md:text-body-16', 'text-title-20')).toBe('md:text-body-16 text-title-20');
  });

  it('lets a later kit shadow replace an earlier one', () => {
    expect(cn('shadow-card-1', 'shadow-card-2')).toBe('shadow-card-2');
  });
});
