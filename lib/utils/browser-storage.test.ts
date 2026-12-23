import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { storageOrMemory } from './browser-storage';

const full = () => vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw new DOMException('Full.', 'QuotaExceededError'); });

beforeEach(() => localStorage.clear());
afterEach(() => { vi.restoreAllMocks(); });

describe('storageOrMemory when a write fails (#508)', () => {
  it('keeps the value for the visit and reads it before the older saved one', () => {
    const storage = storageOrMemory(() => localStorage);
    storage.setItem('a', 'old');
    full();
    expect(() => storage.setItem('a', 'new')).not.toThrow();
    expect(storage.getItem('a')).toBe('new');
  });

  it('a removal takes the kept value and the saved one', () => {
    const storage = storageOrMemory(() => localStorage);
    storage.setItem('a', 'old');
    full();
    storage.setItem('a', 'new');
    storage.removeItem('a');
    expect(storage.getItem('a')).toBeNull();
    expect(localStorage.getItem('a')).toBeNull();
  });

  it('saves again once there is room, and then follows what is saved', () => {
    const storage = storageOrMemory(() => localStorage);
    full();
    storage.setItem('a', 'kept');
    vi.restoreAllMocks();
    storage.setItem('a', 'saved');
    expect(localStorage.getItem('a')).toBe('saved');
    localStorage.setItem('a', 'from another tab');
    expect(storage.getItem('a')).toBe('from another tab');
  });
});
