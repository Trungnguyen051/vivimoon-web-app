import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isTest, withoutComments } from './source-files';

/** The corners the frames draw that are no step of Tailwind's radius scale, which they otherwise follow (#444, ADR 0027).
 *  140px and 220px are half the featured lens's photo on each width: with `rounded-t-full` the browser shrinks its bottom corners to nothing (#531). */
const DRAWN_OFF_SCALE = ['20px', '28px', '40px', '140px', '220px'];

describe('corner radius', () => {
  it('is never rescaled: `--radius` stays unset', () => {
    expect(withoutComments(readFileSync('app/globals.css', 'utf8'))).not.toMatch(/--radius[\w-]*:/);
  });

  it('is written by its name on the scale, by hand only for the five drawn sizes that are no step', () => {
    const found = sourceFiles()
      .filter((path) => !isTest(path))
      .flatMap((path) => [...withoutComments(readFileSync(path, 'utf8')).matchAll(/\brounded(?:-[a-z]{1,2})?-(?:\[([^\]]+)\]|\(([^)]+)\))/g)]
        .filter(([, size]) => !DRAWN_OFF_SCALE.includes(size))
        .map(([name]) => `${path}: ${name}`));

    expect(found, `use a step of the scale (rounded-lg is 8px, xl 12, 2xl 16, 3xl 24, 4xl 32):\n${found.join('\n')}`).toEqual([]);
  });
});
