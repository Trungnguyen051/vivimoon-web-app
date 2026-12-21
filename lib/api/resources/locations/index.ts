import { resolveMode } from '@/lib/api/config';
import { mockLocations, type Locations } from './mock';

/**
 * `locations` is a module, not a resource — it resolves the existing `commerce`
 * resource, like `shipping` (the names it serves are what a shipping rate is keyed by).
 *
 * When commerce migrates, add `./upstream.ts` exporting an object of the same shape and return it below.
 */
export const locations: Locations =
  resolveMode('commerce') === 'mock'
    ? mockLocations
    : (() => {
        throw new Error(
          'commerce is set to upstream but lib/api/resources/locations/upstream.ts does not exist yet',
        );
      })();
