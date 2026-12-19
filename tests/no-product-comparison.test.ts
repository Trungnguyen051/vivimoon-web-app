import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles } from './source-files';

/**
 * Product comparison is deleted (ADR 0037, #376): no toggle, tray, matrix, store or
 * `/api/products/compare`. The word stays in source for unrelated things (`compareAtPrice`,
 * `localeCompare`, `compareDocumentPosition`, prose), so this bans the feature's names instead.
 */
const FEATURE =
  /comparison[\s-]*(tray|matrix|dialog|row|view)|compare[\s-]*(toggle|tray|store|hydrator|request|list|button|cap)\b|useComparison|api\/products\/compare|features\/compare|vivimoon-compare|dict\.compare\b|\bcompare:\s*\{|\.compare\(/i;

describe('product comparison', () => {
  it('is named nowhere in the source', () => {
    const offenders = sourceFiles()
      // This file spells the names it bans.
      .filter((path) => path !== 'tests/no-product-comparison.test.ts')
      .flatMap((path) =>
        readFileSync(path, 'utf8')
          .split('\n')
          .flatMap((line, i) => (FEATURE.test(line) ? [`${path}:${i + 1}: ${line.trim()}`] : [])),
      );
    expect(offenders).toEqual([]);
  });

  it('catches the names it bans', () => {
    for (const name of ['<CompareToggle />', 'useCompareStore', "'/api/products/compare'", 'the Comparison Tray', '  compare: {'])
      expect(name).toMatch(FEATURE);
    for (const word of ['compareAtPrice', 'a.localeCompare(b)', 'compareDocumentPosition', 'compared against its screenshot'])
      expect(word).not.toMatch(FEATURE);
  });
});
