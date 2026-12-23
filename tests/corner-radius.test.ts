import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isTest, withoutComments } from './source-files';

/** Tailwind's radius scale in px, which is the one the Figma frames draw (#444). */
const STEPS = { 2: 'xs', 4: 'sm', 6: 'md', 8: 'lg', 12: 'xl', 16: '2xl', 24: '3xl', 32: '4xl' };

describe('corner radius', () => {
  it('is never rescaled: `--radius` stays unset', () => {
    expect(withoutComments(readFileSync('app/globals.css', 'utf8'))).not.toMatch(/--radius[\w-]*:/);
  });

  it('writes a step of the scale by its name, never as `rounded-[..px]`', () => {
    const oneOff = new RegExp(`\\brounded(?:-[a-z]{1,2})?-\\[(?:${Object.keys(STEPS).join('|')})px\\]`, 'g');
    const found = sourceFiles()
      .filter((path) => !isTest(path))
      .flatMap((path) => (withoutComments(readFileSync(path, 'utf8')).match(oneOff) ?? []).map((name) => `${path}: ${name}`));

    expect(found, `use the scale's name (${Object.values(STEPS).join(', ')}):\n${found.join('\n')}`).toEqual([]);
  });
});
