import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from '@testing-library/react';
import { RECENT_SEARCHES_KEY, RECENT_SEARCHES_MAX, readRecentSearches, withSearch, writeRecentSearches } from './recent-searches';
import { RememberSearch } from './remember-search';

/** Spec #484, "Recent searches". */
describe('withSearch', () => {
  it('puts the newest words first, and moves words searched again to the front', () => {
    expect(withSearch(['lens cận', 'gray'], 'olive air')).toEqual(['olive air', 'lens cận', 'gray']);
    expect(withSearch(['lens cận', 'gray'], 'gray')).toEqual(['gray', 'lens cận']);
  });

  it('keeps the same words in other capitals or accents once, in the newest spelling', () => {
    expect(withSearch(['Đeo Lens', 'gray'], 'deo lens')).toEqual(['deo lens', 'gray']);
    expect(withSearch(['deo lens', 'gray'], 'Đeo lens')).toEqual(['Đeo lens', 'gray']);
  });

  it(`keeps ${RECENT_SEARCHES_MAX}: the ninth pushes out the oldest`, () => {
    expect(RECENT_SEARCHES_MAX).toBe(8);
    expect(withSearch(['h', 'g', 'f', 'e', 'd', 'c', 'b', 'a'], 'i')).toEqual(['i', 'h', 'g', 'f', 'e', 'd', 'c', 'b']);
  });
});

describe('the list on the device', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.restoreAllMocks());

  it('lives under the key the header used before, so a returning shopper keeps theirs', () => {
    localStorage.setItem('vivimoon:recent-searches', '["gray"]');
    expect(readRecentSearches()).toEqual(['gray']);
  });

  it.each([
    ['not JSON', '{oops'],
    ['an object', '{"a":1}'],
    ['a string', '"gray"'],
    ['null', 'null'],
    ['a list holding anything but strings', '["gray",2]'],
  ])('reads storage that is %s as no recent searches', (_name, stored) => {
    localStorage.setItem(RECENT_SEARCHES_KEY, stored);
    expect(readRecentSearches()).toEqual([]);
  });

  it('reads and saves nothing, without failing, when storage is blocked', () => {
    const blocked = () => { throw new DOMException('blocked', 'SecurityError'); };
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(blocked);
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(blocked);
    expect(readRecentSearches()).toEqual([]);
    expect(() => writeRecentSearches(['gray'])).not.toThrow();
  });

  it('saves a Search as its results page opens and as its words change, not as the page is drawn again', () => {
    const { rerender, unmount } = render(<RememberSearch words="gray" />);
    expect(readRecentSearches()).toEqual(['gray']);
    rerender(<RememberSearch words="lens cận" />);
    expect(readRecentSearches()).toEqual(['lens cận', 'gray']);
    // Cleared in the panel, then the page refreshes, as signing in or out does.
    writeRecentSearches([]);
    rerender(<RememberSearch words="lens cận" />);
    expect(readRecentSearches()).toEqual([]);
    unmount();
    render(<RememberSearch words="lens cận" />);
    expect(readRecentSearches()).toEqual(['lens cận']);
  });
});
