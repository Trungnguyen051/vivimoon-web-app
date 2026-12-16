import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { sourceFiles } from './source-files';

/**
 * A route handler parses the request, reads the session, makes one resource call and maps
 * the error (ADR-0028). Handlers sit above the mock/real seam, so work a handler does across
 * two resources would keep running after cutover, on top of the backend doing it.
 *
 * Counted by resource, not by file: `account` and `account/mock` (for an error class) are one.
 */
const RESOURCE_IMPORT = /from\s+['"]@\/lib\/api\/resources\/([^/'"]+)/g;

const handlers = sourceFiles('app/api').filter((path) => /[\\/]route\.ts$/.test(path));

describe('a route handler imports one resource (ADR-0028)', () => {
  it('finds the handlers', () => {
    expect(handlers.length).toBeGreaterThan(30);
  });

  it.each(handlers)('%s', (path) => {
    const resources = new Set([...readFileSync(path, 'utf8').matchAll(RESOURCE_IMPORT)].map((m) => m[1]));
    expect([...resources].length, [...resources].join(', ')).toBeLessThanOrEqual(1);
  });
});
