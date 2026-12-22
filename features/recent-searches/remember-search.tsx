'use client';
import { useEffect } from 'react';
import { readRecentSearches, withSearch, writeRecentSearches } from './recent-searches';

/**
 * Saves a Search on this device as its results page opens, the one moment it is saved (spec #484). Draws nothing.
 * It saves on every render, not only when the words change: the same words can be removed in the panel and searched again,
 * which opens the page it is already on.
 */
export function RememberSearch({ words }: { words: string }) {
  useEffect(() => writeRecentSearches(withSearch(readRecentSearches(), words)));
  return null;
}
