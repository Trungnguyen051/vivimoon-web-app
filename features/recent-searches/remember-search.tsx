'use client';
import { useEffect } from 'react';
import { holdsPrivate } from '@/lib/analytics/private-words';
import { useAnalytics } from '@/lib/analytics/use-analytics';
import { readRecentSearches, withSearch, writeRecentSearches } from './recent-searches';

/**
 * The words Google was told of since the page loaded, so that coming Back to the results is no new search.
 * shortcut: a reload counts the search again, and a popular keyword pressed twice on "nothing found" counts once, revisit if reports show it.
 */
const counted = new Set<string>();

/** The shopper searches for these words anew: their results count again (#553). */
export const searchAnew = (words: string) => counted.delete(words);

/**
 * Saves a Search on this device as its results page opens, the one moment it is saved (spec #484), and tells Google of it once
 * (#553). Draws nothing.
 * It saves when the page opens and when its words change, not on every render: a refresh (signing in or out) would bring back
 * words the shopper just cleared. The same words searched again from the panel load the page, so they are saved again (`SearchPanel`).
 *
 * @summary Saves the results page's words as a recent search and counts the search; draws nothing.
 */
export function RememberSearch({ words }: { words: string }) {
  const { track } = useAnalytics();
  useEffect(() => writeRecentSearches(withSearch(readRecentSearches(), words)), [words]);
  useEffect(() => {
    if (counted.has(words) || holdsPrivate(words)) return;
    counted.add(words);
    track({ name: 'search', params: { search_term: words } });
  }, [words, track]);
  return null;
}
