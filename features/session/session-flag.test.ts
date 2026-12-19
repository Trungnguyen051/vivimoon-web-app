import { describe, it, expect, vi, afterEach } from 'vitest';
import { sessionFlag } from './session-flag';

afterEach(() => {
  vi.restoreAllMocks();
  sessionStorage.clear();
});

describe('sessionFlag', () => {
  it('is off until set, then on for the visit, and off again once cleared', () => {
    const flag = sessionFlag('test-flag');
    expect(flag.get()).toBe(false);
    flag.set(true);
    expect(flag.get()).toBe(true);
    expect(sessionFlag('test-flag').get()).toBe(true);
    flag.set(false);
    expect(flag.get()).toBe(false);
  });

  it('tells each subscriber when it changes, until it unsubscribes', () => {
    const flag = sessionFlag('test-flag');
    const listener = vi.fn();
    const stop = flag.subscribe(listener);
    flag.set(true);
    expect(listener).toHaveBeenCalledOnce();
    stop();
    flag.set(false);
    expect(listener).toHaveBeenCalledOnce();
  });

  it('reads off and never throws when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => { throw new Error('blocked'); });
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new Error('blocked'); });
    const flag = sessionFlag('test-flag');
    expect(() => flag.set(true)).not.toThrow();
    expect(flag.get()).toBe(false);
  });
});
