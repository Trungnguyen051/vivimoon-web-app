import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { SEGMENT_ROOT } from './route-tree';
import { sourceFiles, withoutComments } from './source-files';

/**
 * Every page names itself through the one helper (`lib/seo/page-metadata.ts`, spec #526): without it a page falls back to the
 * site's own title, and a private one is left open to search engines. Walks the pages as the page transition guard does.
 */
const FACTORY = 'components/layout/empty-titled-page.tsx';
const read = (path: string) => withoutComments(readFileSync(path, 'utf8'));
const pages = sourceFiles(SEGMENT_ROOT).filter((path) => path.endsWith('/page.tsx'));

/** The catch-all only throws `notFound()`, and the retired addresses only redirect: no tab ever shows them. */
const rendersNothing = (path: string) => /\):\s*(?:never|Promise<never>)\s*\{/.test(readFileSync(path, 'utf8'));

const callsHelper = (source: string) =>
  /from '@\/lib\/seo\/page-metadata'/.test(source) && /\b(?:fixedPageMetadata|pageMetadata)\(/.test(source);
const exportsMetadata = (source: string) => /export (?:async function|const) generateMetadata\b|export \{ generateMetadata \}/.test(source);

describe('every page gets its title from the helper', () => {
  it('finds the pages', () => {
    expect(pages.length).toBeGreaterThan(30);
  });

  it('the empty titled pages get it from their factory', () => {
    expect(callsHelper(read(FACTORY))).toBe(true);
  });

  it.each(pages.filter((path) => !rendersNothing(path)))('%s', (path) => {
    const source = read(path);
    expect(exportsMetadata(source), 'exports no generateMetadata').toBe(true);
    expect(callsHelper(source) || /generateMetadata \} = emptyTitledPage\(/.test(source), 'does not use the helper').toBe(true);
  });

  it.each(sourceFiles('app').filter((path) => /\/(?:page|layout|not-found)\.tsx$/.test(path)))(
    '%s writes no robots mark, canonical address or fixed metadata of its own',
    (path) => {
      expect(read(path)).not.toMatch(/\brobots:|\balternates:|\bcanonical:|export const metadata\b/);
    },
  );
});
