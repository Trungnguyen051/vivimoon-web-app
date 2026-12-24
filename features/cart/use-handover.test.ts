import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useHandover } from './use-handover';

describe('useHandover', () => {
  it('fades in content that took the place of a skeleton', () => {
    const { result, rerender } = renderHook(useHandover, { initialProps: true });
    rerender(false);
    expect(result.current).toContain('starting:opacity-0');
  });

  it('gives content that was there from the start no fade: a tap or Back replays nothing', () => {
    expect(renderHook(useHandover, { initialProps: false }).result.current).toBeUndefined();
  });
});
