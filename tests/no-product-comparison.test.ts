import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, withoutComments } from './source-files';

/**
 * Product comparison is deleted (ADR 0037, #376): no toggle, tray, matrix, store, dictionary
 * entries or `/api/products/compare`. Outside comments, the source spells `compar` only in these
 * words, none of them the feature; a new word is either a way back for it or one to add here.
 */
const UNRELATED = new Set(['compareAt', 'compareAtPrice', 'compareAtUnitPrice', 'localeCompare', 'compareDocumentPosition']);

const comparWords = (source: string) =>
  [...withoutComments(source).matchAll(/[\w-]*compar[\w-]*/gi)].map(([word]) => word);

describe('product comparison', () => {
  it('leaves only unrelated words spelling compar in the source', () => {
    const offenders = sourceFiles()
      // This file spells the words it checks.
      .filter((path) => path !== 'tests/no-product-comparison.test.ts')
      .flatMap((path) =>
        comparWords(readFileSync(path, 'utf8'))
          .filter((word) => !UNRELATED.has(word))
          .map((word) => `${path}: ${word}`),
      );
    expect(offenders).toEqual([]);
  });

  it('reads code, not comments', () => {
    expect(comparWords("// compared against its screenshot\nconst a = b.localeCompare(c);")).toEqual(['localeCompare']);
    expect(comparWords("<CompareToggle />\nfetch('/api/products/compare');\n  compare: {")).toEqual(['CompareToggle', 'compare', 'compare']);
  });
});
