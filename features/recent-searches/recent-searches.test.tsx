import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { render } from '@testing-library/react';
import { RECENT_SEARCHES_KEY, RECENT_SEARCHES_MAX, readRecentSearches, withSearch, writeRecentSearches } from './recent-searches';
import { RememberSearch } from './remember-search';

const track = vi.hoisted(() => vi.fn());
vi.mock('@/lib/analytics/use-analytics', () => ({ useAnalytics: () => ({ track }) }));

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

// The module keeps what it has counted for the whole visit, so each test searches for words of its own.
describe('the search Google is told of', () => {
  beforeEach(() => {
    localStorage.clear();
    track.mockClear();
  });

  it('holds the words as typed, once: not again as the page is drawn again or come back to', () => {
    const { rerender, unmount } = render(<StrictMode><RememberSearch words="Kính Râm" /></StrictMode>);
    rerender(<StrictMode><RememberSearch words="Kính Râm" /></StrictMode>);
    unmount();
    render(<RememberSearch words="Kính Râm" />);
    expect(track).toHaveBeenCalledExactlyOnceWith({ name: 'search', params: { search_term: 'Kính Râm' } });
  });

  it.each([['reload', 0], ['back_forward', 0], ['navigate', 1]] as const)('is sent for a results page the browser opens by %s %i times', async (type, times) => {
    window.history.replaceState(null, '', '/vi/search?q=+contour+');
    vi.stubGlobal('performance', { ...performance, now: () => 0, getEntriesByType: () => [{ type }] });
    vi.resetModules(); // a full load
    const loaded = await import('./remember-search');
    vi.unstubAllGlobals();
    render(<loaded.RememberSearch words="contour" />);
    expect(track).toHaveBeenCalledTimes(times);
  });

  it('is sent for other words on the same page', () => {
    const { rerender } = render(<RememberSearch words="hazel" />);
    rerender(<RememberSearch words="olive" />);
    expect(track.mock.calls.map(([event]) => event.params.search_term)).toEqual(['hazel', 'olive']);
  });

  it.each(['VVM-8K2QZ7M4T1XW9B3C', '0912 345 678'])('is not sent for "%s", which is still saved on the device', (words) => {
    render(<RememberSearch words={words} />);
    expect(track).not.toHaveBeenCalled();
    expect(readRecentSearches()).toEqual([words]);
  });
});
