import { resolveMode } from '@/lib/api/config';
import { mockSearch, type Search } from './mock';

/**
 * Server Components import this directly, as they do catalog.
 *
 * `search` is its own resource key rather than a corner of `discovery`: a result is a lens or an
 * Article, so it waits for `catalog` and `editorial`, and Products Home should not wait for Articles.
 */
export const search: Search =
  resolveMode('search') === 'mock'
    ? mockSearch
    : (() => {
        throw new Error(
          'search is set to upstream but lib/api/resources/search/upstream.ts does not exist yet',
        );
      })();
