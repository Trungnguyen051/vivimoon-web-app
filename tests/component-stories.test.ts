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
  'components/commerce/article-cards.tsx': WHEN,
  'components/commerce/cart-line-item.tsx': WHEN,
  'components/commerce/cart-upsell.tsx': WHEN,
  'components/commerce/copy-button.tsx': WHEN,
  'components/commerce/favorite-button.tsx': WHEN,
  'components/commerce/guide-feedback.tsx': WHEN,
  'components/commerce/lead-article.tsx': WHEN,
  'components/commerce/line-summary.tsx': WHEN,
  'components/commerce/listing-frame.tsx': WHEN,
  'components/commerce/makeup-looks.tsx': WHEN,
  'components/commerce/mini-cart.tsx': WHEN,
  'components/commerce/newsletter-signup.tsx': WHEN,
  'components/commerce/order-actions.tsx': WHEN,
  'components/commerce/order-detail-view.tsx': WHEN,
  'components/commerce/order-history-card.tsx': WHEN,
  'components/commerce/order-line-review.tsx': WHEN,
  'components/commerce/order-lookup-form.tsx': WHEN,
  'components/commerce/order-status-timeline.tsx': WHEN,
  'components/commerce/order-summary.tsx': WHEN,
  'components/commerce/payment-method-picker.tsx': WHEN,
  'components/commerce/picture-morph.tsx': WHEN,
  'components/commerce/product-grid.tsx': WHEN,
  'components/commerce/radio-card.tsx': WHEN,
  'components/commerce/reading-theme-chips.tsx': WHEN,
  'components/commerce/review-form.tsx': WHEN,
  'components/commerce/review-media-field.tsx': WHEN,
  'components/commerce/rx-selector.tsx': WHEN,
  'components/commerce/search-form.tsx': WHEN,
  'components/commerce/shipping-block.tsx': WHEN,
  'components/commerce/spend-tier-progress.tsx': WHEN,
  'components/commerce/step-heading.tsx': WHEN,
  'components/commerce/swipe-row.tsx': WHEN,
  'components/commerce/voucher-picker.tsx': WHEN,
  'components/layout/boundary-strings.tsx': WHEN,
  'components/layout/facet-browser.tsx': WHEN,
  'components/layout/facet-value.tsx': WHEN,
  'components/layout/home-section.tsx': WHEN,
  'components/layout/logo.tsx': WHEN,
  'components/layout/mega-nav.tsx': WHEN,
  'components/layout/page-container.tsx': WHEN,
  'components/layout/search-box.tsx': WHEN,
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
