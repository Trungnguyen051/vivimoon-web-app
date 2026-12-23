import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles } from './source-files';

const GUARD = 'tests/ui-icons.test.ts';

/**
 * Every icon comes from `@untitledui/icons`, the set the designer draws with; lucide would be a second one nobody
 * designed (#279, #532). shadcn's parts are pasted in with lucide icons, so its name may appear nowhere in the source,
 * comments included, nor in the three files that brought it in. This file has to name what it bans.
 */
describe('icons', () => {
  it('names lucide in no source file, dependency, shadcn setting or style', () => {
    const files = [...sourceFiles().filter((path) => path !== GUARD), 'package.json', 'components.json', 'app/globals.css'];
    expect(files.filter((path) => /lucide/i.test(readFileSync(path, 'utf8')))).toEqual([]);
  });
});
