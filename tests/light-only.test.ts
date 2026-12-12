import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, withoutComments } from './source-files';

/**
 * The finalized UI is light only (#269): the kit defines no dark palette, and a `dark:`
 * class or theme block would be a second look nobody designed. shadcn pastes both back in
 * with every `shadcn add`, so the deletion only sticks while this holds.
 */
describe('light only', () => {
  it('has no dark variant in any source file', () => {
    const offenders = sourceFiles()
      // This file spells the pattern it bans.
      .filter((path) => path !== 'tests/light-only.test.ts')
      .flatMap((path) =>
        [...withoutComments(readFileSync(path, 'utf8')).matchAll(/(?<![\w-])dark:[^\s"'`]+/g)].map(
          (match) => `${path}: ${match[0]}`,
        ),
      );
    expect(offenders).toEqual([]);
  });

  it('has no dark theme in the global stylesheet', () => {
    const css = readFileSync('app/globals.css', 'utf8');
    expect(css).not.toMatch(/\.dark\b|@custom-variant dark/);
  });
});
