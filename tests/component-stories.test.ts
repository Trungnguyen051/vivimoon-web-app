import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { sourceFiles, isStory, isTest } from './source-files';

/**
 * AGENTS.md: every component you create or change gets stories. Four components of spec #384 had none and
 * four evidence reviews passed anyway, so the rule is a check. A component file with no sibling
 * `*.stories.tsx` is listed here with the reason it has none; the list shrinks as stories arrive.
 */
/** On master without stories when this check arrived (#384 retro); none was written then. */
const WHEN = 'predates the check; no stories yet';
const NO_STORIES: Record<string, string> = {
  'components/commerce/favorite-button.tsx': WHEN,
  'components/commerce/guide-feedback.tsx': WHEN,
  'components/commerce/lens-selects.tsx': 'a part of `CartLineItem`, whose stories draw it in every state',
  'components/commerce/line-summary.tsx': WHEN,
  'components/commerce/lookup-answer.tsx': 'draws nothing; focus after a search needs a page load in a real browser, `track-view.test.tsx` holds when it moves',
  'components/commerce/picture-morph.tsx': WHEN,
  'components/commerce/product-grid.tsx': WHEN,
  'components/commerce/rx-selector.tsx': WHEN,
  'components/layout/arrive.tsx': 'draws nothing; a rise needs a navigation in a real browser, which `scripts/tap-pages.mjs` checks (#588)',
  'components/layout/boundary-strings.tsx': WHEN,
  'components/layout/facet-browser.tsx': WHEN,
  'components/layout/facet-value.tsx': WHEN,
  'components/layout/logo.tsx': WHEN,
  'components/layout/mega-nav.tsx': WHEN,
  'components/layout/page-container.tsx': WHEN,
  'components/layout/page-outline.tsx': 'draws nothing of its own; the outline it hands on has its own stories (`ProductOutline`)',
  'components/layout/page-top.tsx': 'draws nothing; where a page opens needs a navigation in a real browser, which `scripts/tap-pages.mjs` checks (#607)',
  'components/layout/site-chrome.tsx': WHEN,
};

/** A component is an exported capitalised function or const (not an ALL_CAPS constant). */
const EXPORTS_COMPONENT = /^export\s+(?:default\s+)?(?:async\s+)?(?:function\s+|const\s+)[A-Z]\w*[a-z]\w*/m;

const components = () => sourceFiles('components').filter((path) => path.endsWith('.tsx') && !isStory(path) && !isTest(path));

describe('component stories', () => {
  it('every component file has a sibling stories file or an allowlist reason', () => {
    const missing = components().filter(
      (path) => EXPORTS_COMPONENT.test(readFileSync(path, 'utf8')) && !existsSync(path.replace(/\.tsx$/, '.stories.tsx')) && !(path in NO_STORIES),
    );
    expect(missing).toEqual([]);
  });

  it('the allowlist holds only files that exist, still lack stories, and give a reason', () => {
    const stale = Object.entries(NO_STORIES).filter(
      ([path, why]) => !existsSync(path) || existsSync(path.replace(/\.tsx$/, '.stories.tsx')) || !why.trim(),
    );
    expect(stale).toEqual([]);
  });
});
