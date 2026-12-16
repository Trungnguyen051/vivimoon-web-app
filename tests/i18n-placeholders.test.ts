import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { en } from '@/lib/i18n/dictionaries/en';
import { vi } from '@/lib/i18n/dictionaries/vi';
import { sourceFiles, withoutComments } from './source-files';

/** Every string with its key path, so a mismatch names the entry. */
function strings(node: unknown, path = ''): [string, string][] {
  if (typeof node === 'string') return [[path, node]];
  if (node && typeof node === 'object') {
    return Object.entries(node).flatMap(([k, v]) => strings(v, path ? `${path}.${k}` : k));
  }
  return [];
}

const names = (s: string) => [...new Set([...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]))].sort().join(',');

describe('message placeholders', () => {
  it('names the same placeholders in en and vi for every key', () => {
    const viStrings = new Map(strings(vi));
    const enStrings = new Map(strings(en));
    const keys = new Set([...enStrings.keys(), ...viStrings.keys()]);
    const differing = [...keys].flatMap((key) => {
      const a = enStrings.get(key); const b = viStrings.get(key);
      if (a === undefined || b === undefined) return [`${key}: missing in ${a === undefined ? 'en' : 'vi'}`];
      return names(a) === names(b) ? [] : [`${key}: en {${names(a)}} vs vi {${names(b)}}`];
    });
    expect(differing, `placeholders differ between locales:\n${differing.join('\n')}`).toEqual([]);
  });

  it('is filled through fill(), never an inline .replace', () => {
    const inline = sourceFiles()
      .filter((path) => path !== 'lib/i18n/fill.ts')
      .filter((path) => /\.replace(?:All)?\(\s*['"`]\{/.test(withoutComments(readFileSync(path, 'utf8'))));
    expect(inline, `inline placeholder replace — use fill() from lib/i18n/fill.ts:\n${inline.join('\n')}`).toEqual([]);
  });
});
