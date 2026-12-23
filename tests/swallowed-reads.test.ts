import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, withoutComments } from './source-files';
import { SEGMENT_ROOT } from './route-tree';

/**
 * A page or layout that draws without a failed read logs the error: the page answers 200, so that line is the only trace
 * (retro of #526). A catch that takes no error cannot log it.
 */
const swallows = (source: string) => /\.catch\(\s*(async\s*)?\(\s*\)|\bcatch\s*\{/.test(withoutComments(source));

describe('a failed read in a page or layout', () => {
  it('is caught with its error', () => {
    const files = sourceFiles(SEGMENT_ROOT).filter((path) => /\/(page|layout)\.tsx$/.test(path));
    expect(files.length).toBeGreaterThan(0);
    expect(files.filter((path) => swallows(readFileSync(path, 'utf8')))).toEqual([]);
  });

  it('tells a swallowed error from a logged one', () => {
    expect(swallows('read().catch(() => [])')).toBe(true);
    expect(swallows('try { await read(); } catch { return null; }')).toBe(true);
    expect(swallows("read().catch((error) => { console.error('Read failed', error); return []; })")).toBe(false);
  });
});
