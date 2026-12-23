'use client';
import { useEffect } from 'react';
import { readRecentSearches, withSearch, writeRecentSearches } from './recent-searches';

/**
 * Saves a Search on this device as its results page opens, the one moment it is saved (spec #484). Draws nothing.
 * It saves when the page opens and when its words change, not on every render: a refresh (signing in or out) would bring back
 * words the shopper just cleared. The same words searched again from the panel load the page, so they are saved again (`SearchPanel`).
 *
 * @summary Saves the results page's words as a recent search; draws nothing.
 */
export function RememberSearch({ words }: { words: string }) {
  useEffect(() => writeRecentSearches(withSearch(readRecentSearches(), words)), [words]);
  return null;
}
