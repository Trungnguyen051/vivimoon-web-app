import { beforeAll, describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { compile } from '@tailwindcss/node';
import { sourceFiles, isTest, withoutComments } from './source-files';

/**
 * The motion vocabulary (#310, spec #326): a few names, defined once in the theme. A component
 * says `duration-base ease-in-out`, never a number, so a later change of timing is one edit.
 * The quiz card's three springs (#574) are checked against their physics below.
 */
const TOKENS = {
  'duration-fast': '150ms',
  'duration-base': '250ms',
  'duration-slow': '400ms',
  'duration-fly-to-cart': '600ms',
  'duration-arrive': '600ms',
  'ease-out': 'cubic-bezier(.22,1,.36,1)',
  'ease-in-out': 'cubic-bezier(.4,0,.2,1)',
} as const;

/** Files converted to the vocabulary. A later area adds each file it converts. */
const CONVERTED = [
  'components/ui/sheet.tsx',
  'components/ui/drawer.tsx',
  'components/ui/accordion.tsx',
  'components/ui/navigation-menu.tsx',
  'components/layout/announcement-bar.tsx',
  'components/layout/header.tsx',
  'components/layout/mega-nav.tsx',
  'components/layout/facet-browser.tsx',
  'components/layout/facet-value.tsx',
  'components/layout/mobile-nav.tsx',
  'components/layout/footer.tsx',
  'app/[locale]/home/page.tsx',
  'components/layout/page-transition.tsx',
  'components/layout/arrive.tsx',
  'components/layout/fade-image.tsx',
  // Sign-in pop-up and account menu (spec #343).
  'features/toast/toast-host.tsx',
  'features/toast/toast-store.ts',
  'components/ui/toast.tsx',
  'components/ui/dialog.tsx',
  'features/auth/auth-store.ts',
  'features/auth/auth-popup.tsx',
  'features/auth/sign-in-step.tsx',
  'features/auth/use-signed-in.ts',
  'features/auth/sign-up-step.tsx',
  'features/auth/code-step.tsx',
  'features/auth/phone-input.tsx',
  'features/auth/step-parts.tsx',
  'features/auth/complete-profile-step.tsx',
  'features/auth/welcome-step.tsx',
  'components/commerce/voucher-ticket.tsx',
  'components/commerce/cart-totals.tsx',
  'components/commerce/cart-totals.stories.tsx',
  'components/commerce/cart-summary-card.stories.tsx',
  'components/commerce/sticky-action-bar.stories.tsx',
  'stories/cart-page.stories.tsx',
  'components/commerce/cart-summary-card.tsx',
  'components/commerce/sticky-action-bar.tsx',
  'features/auth/forgot-password-step.tsx',
  'features/account-menu/account-menu.tsx',
  'features/account-menu/rows.ts',
  'features/loyalty/read-loyalty.ts',
  'features/account-menu/sign-out.tsx',
  'features/auth/opener.ts',
  'features/auth/auth-opener.tsx',
  'app/[locale]/account/account-sign-in.tsx',
  // Products home and the product list (spec #365).
  'components/commerce/product-card.stories.tsx',
  'components/commerce/hero-carousel.tsx',
  'components/commerce/hero-carousel.stories.tsx',
  'components/commerce/category-grid.tsx',
  'components/commerce/category-grid.stories.tsx',
  'components/commerce/shop-by-filter.tsx',
  'components/commerce/shop-by-filter.stories.tsx',
  'components/commerce/swipe-row.tsx',
  'components/commerce/listing-frame.tsx',
  'components/commerce/collection-filters.tsx',
  'components/commerce/collection-filters.stories.tsx',
  'components/commerce/collection-filters-sheet.stories.tsx',
  'components/commerce/power-box.tsx',
  'components/commerce/power-box.stories.tsx',
  'components/commerce/active-filters.stories.tsx',
  'stories/product-list-page.stories.tsx',
  'components/commerce/featured-lens-carousel.tsx',
  'components/commerce/featured-lens-carousel.stories.tsx',
  'components/commerce/tv-carousel.tsx',
  'components/commerce/carousel-dots.tsx',
  'components/commerce/carousel-dots.stories.tsx',
  'components/commerce/tv-carousel.stories.tsx',
  'components/commerce/returns-banner.tsx',
  'components/commerce/returns-banner.stories.tsx',
  'components/commerce/quiz-card.tsx',
  'components/commerce/throw-card.ts',
  'components/commerce/quiz-card.stories.tsx',
  'stories/products-home-page.stories.tsx',
  'components/ui/tabs.tsx',
  'components/ui/toggle-group.tsx',
  'components/ui/carousel.tsx',
  'components/ui/carousel.stories.tsx',
  'lib/products/lens-line.ts',
  'content/mock/product-menu.ts',
  // Quick-add and the product page (spec #384): the buy box (#385).
  'components/commerce/use-buy-box.ts',
  'components/commerce/rx-selector.tsx',
  'components/commerce/add-to-cart.tsx',
  'components/commerce/add-to-cart.stories.tsx',
  // The product page top (#388).
  'components/commerce/lens-viewer.tsx',
  'components/commerce/lens-viewer.stories.tsx',
  'components/commerce/gift-box.tsx',
  'components/commerce/gift-box.stories.tsx',
  'app/[locale]/product/[slug]/page.tsx',
  // Quick-add and the flight (#387).
  'components/commerce/quick-add.tsx',
  'components/commerce/quick-add.stories.tsx',
  // The phone's bar, sheet and toast (#390).
  'components/commerce/product-buy-box.tsx',
  'components/commerce/product-buy-box.stories.tsx',
  'components/commerce/price-tag.tsx',
  'components/commerce/price-tag.stories.tsx',
  'features/cart/fly-to-cart.ts',
  // The product page sections (#389).
  'components/commerce/product-description.tsx',
  'components/commerce/product-description.stories.tsx',
  'components/commerce/beginner-faq.tsx',
  'components/commerce/beginner-faq.stories.tsx',
  'components/commerce/card-accordion.tsx',
  'components/commerce/card-accordion.stories.tsx',
  // Tones, buyers' photos, videos and related lenses (#391).
  'components/commerce/section-carousel.tsx',
  'components/commerce/makeup-tones.tsx',
  'components/commerce/makeup-tones.stories.tsx',
  'components/commerce/buyer-photos.tsx',
  'components/commerce/buyer-photos.stories.tsx',
  'components/commerce/product-videos.tsx',
  'components/commerce/product-videos.stories.tsx',
  'components/commerce/collection-carousel.tsx',
  // Recently viewed (#392).
  'components/commerce/recently-viewed.tsx',
  'components/commerce/recently-viewed.stories.tsx',
  'features/recently-viewed/recently-viewed.ts',
  // The cart's "Mã giảm giá" card (#402).
  'components/commerce/voucher-card.tsx',
  'components/commerce/voucher-card.stories.tsx',
  'components/commerce/voucher-ticket.stories.tsx',
  'components/commerce/freeship-progress.tsx',
  'components/commerce/freeship-progress.stories.tsx',
  'components/commerce/sign-in-banner.tsx',
  'components/commerce/sign-in-banner.stories.tsx',
  // The card picture morph (#393).
  'components/commerce/picture-morph.tsx',
  'components/commerce/product-card.tsx',
  // The whole product page (#394).
  'stories/product-page.stories.tsx',
  // The cart list (spec #399, #401).
  'components/commerce/cart-line-item.tsx',
  'components/commerce/cart-line-item.stories.tsx',
  'features/cart/use-line-powers.ts',
  'app/[locale]/cart/cart-view.tsx',
  // The mobile voucher pop-up (#404).
  'components/commerce/voucher-popup.tsx',
  'components/commerce/voucher-popup.stories.tsx',
  'components/commerce/voucher-code-box.tsx',
  'components/commerce/voucher-code-box.stories.tsx',
  // The cart's and the checkout's skeleton giving way to the content (#594).
  'features/cart/use-handover.ts',
];

/**
 * Three files ask for reduced motion themselves, as the global CSS rule cannot reach what moves there: the flight and the quiz's
 * thrown card (#574) run on `Element.animate()` (spec #384, "Reduced motion: no flight and no bump"), and Embla moves the shared
 * carousel's slides by script (#456).
 */
const OWN_REDUCED_MOTION = ['features/cart/fly-to-cart.ts', 'components/commerce/throw-card.ts', 'components/ui/carousel.tsx'];

const GLOBALS = 'app/globals.css';

const TOKEN_DURATION = /\bduration-(?:fast|base|slow|fly-to-cart|arrive)\b/;
const TOKEN_EASE = /\bease-(?:out|in-out)\b/;
/** `view-transition-name` names an element for the page change (#338); it does not move it. */
const MOVES = /(?<!-)\btransition(?:-[a-z]+)?\b|\banimate-[a-z[]/;

describe('motion tokens', () => {
  let compiler: Awaited<ReturnType<typeof compile>>;
  beforeAll(async () => {
    compiler = await compile(readFileSync(GLOBALS, 'utf8'), { base: process.cwd(), onDependency: () => {} });
  });

  it.each(Object.entries(TOKENS))('%s is a utility worth %s', (utility, value) => {
    const css = compiler.build([utility]).replace(/\s+/g, '');
    const rule = css.match(new RegExp(`\\.${utility}\\{[^}]*\\}`))?.[0] ?? '';
    // The theme variable the utility reads is printed in :root, so follow it to its value.
    const variable = rule.match(/var\((--[a-z-]+)\)/)?.[1];
    const resolved = variable ? css.match(new RegExp(`${variable}:([^;}]+)`))?.[1] : rule;
    expect(resolved?.replace(/0\./g, '.')).toContain(value.replace(/\s+/g, ''));
  });
});

/**
 * The quiz card's springs (#574), with the stiffness and damping of the React Bits Stack the owner chose. `fling` stops 94% of the
 * way out, where that component turns the card round; `tuck` takes over there with the speed the card still has.
 */
describe('spring tokens', () => {
  const css = readFileSync(GLOBALS, 'utf8');
  const spring = (stiffness: number, damping: number, from: number, speed: number, ms: number) => {
    const h = 0.00001;
    const steps = Math.round(ms / 1000 / h);
    const path = [from];
    let [x, v] = [from, speed];
    for (let i = 0; i < steps; i++) {
      v += (stiffness * (1 - x) - damping * v) * h;
      x += v * h;
      path.push(x);
    }
    return { at: (part: number) => path[Math.round(part * steps)], speed: v };
  };
  const token = (name: string) => ({
    ms: Number(css.match(new RegExp(`--transition-duration-${name}: (\\d+)ms`))?.[1]),
    points: css.match(new RegExp(`--ease-${name}: linear\\(([^)]*)\\)`))?.[1].split(',').map(Number) ?? [],
  });
  const fling = spring(650, 42, 0, 0, token('fling').ms);

  it.each([
    ['fling', fling, 0.94],
    // Measured from the far end home, so the speed outward is backwards.
    ['tuck', spring(240, 28, 0.06, -fling.speed, token('tuck').ms), 1],
    ['place', spring(260, 24, 0, 0, token('place').ms), 1],
  ] as const)('%s follows its spring', (name, path, end) => {
    const { points } = token(name);
    expect(points.length).toBeGreaterThan(5);
    points.forEach((point, i) => expect(point, `point ${i}`).toBeCloseTo(path.at(i / (points.length - 1)), 2));
    expect(points.at(-1)).toBe(end);
  });
});

describe('motion guard', () => {
  it.each(CONVERTED)('%s names its timing with tokens only', (path) => {
    const source = withoutComments(readFileSync(path, 'utf8'));
    const raw = [
      ...(source.match(/\bduration-(?:\d+|\[[^\]]*\]|\([^)]*\))/g) ?? []),
      ...(source.match(/\bdelay-(?:\d+|\[[^\]]*\])/g) ?? []),
      ...(source.match(/\bease-(?:linear|in(?!-out)\b|\[[^\]]*\]|\([^)]*\))/g) ?? []),
      ...(source.match(/cubic-bezier|\b\d*\.?\d+m?s\b/g) ?? []),
    ];
    expect(raw, `raw duration or easing in ${path}`).toEqual([]);
  });

  /** A class list that moves without naming its timing falls back to Tailwind's default 150ms. */
  it.each(CONVERTED)('%s gives every moving class list a duration and an easing token', (path) => {
    const lists = withoutComments(readFileSync(path, 'utf8')).match(/"[^"]*"/g) ?? [];
    const untimed = lists.filter((list) => MOVES.test(list) && !(TOKEN_DURATION.test(list) && TOKEN_EASE.test(list)));
    expect(untimed, `class list moves without token timing in ${path}`).toEqual([]);
  });

  /**
   * Reduced motion is one rule, in the global stylesheet: nothing moves, an accordion snaps,
   * only fast fades remain, and the view-transition pseudo-elements (the page change, #338)
   * inherit it. Read from the stylesheet, since jsdom runs no animation to time.
   */
  it('keeps one global reduced-motion rule that covers view transitions', () => {
    const css = readFileSync(GLOBALS, 'utf8');
    const blocks = css.split('@media (prefers-reduced-motion: reduce)');
    expect(blocks, 'exactly one reduced-motion rule in the global stylesheet').toHaveLength(2);
    const rule = blocks[1];
    for (const selector of ['::view-transition-group(*)', '::view-transition-old(*)', '::view-transition-new(*)']) {
      expect(rule, `the rule covers ${selector}`).toContain(selector);
    }
    expect(rule, 'keyframe motion (an accordion) snaps').toMatch(/animation-duration:\s*0s\s*!important/);
    expect(rule, 'only opacity transitions remain').toMatch(/transition-property:\s*opacity\s*!important/);
    expect(rule, 'what remains runs at fast').toMatch(/transition-duration:\s*var\(--transition-duration-fast\)\s*!important/);
    expect(rule, 'a closing popup fades in place before its exit translate applies').toMatch(
      /\[data-ending-style\]\s*\{[^}]*transition-delay:\s*0s,\s*var\(--transition-duration-fast\)/,
    );
    // Only transitions are cut above, so a hover zoom would still snap; a picture marked to zoom stays still (#337).
    expect(rule, 'a hover zoom stays still').toMatch(/\[data-hover-zoom\]\s*\{[^}]*scale:\s*none\s*!important/);
    for (const name of ['reduced-motion-fade-out', 'reduced-motion-fade-in']) {
      expect(css, `the page change falls back to the ${name} keyframes`).toContain(`@keyframes ${name}`);
    }
  });

  /** The page change (#338): old out over fast with ease-in-out, new in over base with ease-out, by name. */
  it('times the page change with tokens', () => {
    const css = readFileSync(GLOBALS, 'utf8').split('@media (prefers-reduced-motion: reduce)')[0];
    const rule = (selector: string) => css.match(new RegExp(`${selector.replace(/[().]/g, '\\$&')}[^{]*\\{([^}]*)\\}`))?.[1] ?? '';
    expect(rule('::view-transition-old(.page)')).toMatch(/animation-duration:\s*var\(--transition-duration-fast\);\s*animation-timing-function:\s*var\(--ease-in-out\)/);
    expect(rule('::view-transition-new(.page)')).toMatch(/animation-duration:\s*var\(--transition-duration-base\);\s*animation-timing-function:\s*var\(--ease-out\)/);
    const pageChange = css.match(/::view-transition[^{]*\{[^}]*\}/g) ?? [];
    expect(pageChange.length, 'the page-change rules are found').toBeGreaterThan(0);
    expect(pageChange.join('\n').match(/cubic-bezier|\b\d*\.?\d+m?s\b/g), 'raw duration or easing in the page change').toBeNull();
  });

  /** The calm arrival (spec #585): the owner's time, rise and step, by name. */
  it('times what arrives with its tokens', () => {
    const css = readFileSync(GLOBALS, 'utf8').split('@media (prefers-reduced-motion: reduce)')[0];
    expect(css).toMatch(/--arrive-rise:\s*24px;/);
    expect(css).toMatch(/--arrive-step:\s*70ms;/);
    expect(css.match(/\[data-arriving\]\s*\{([^}]*)\}/)?.[1].trim()).toBe(
      'animation: arrive var(--transition-duration-arrive) var(--ease-out) calc(var(--arrive-turn) * var(--arrive-step)) backwards;',
    );
    expect(css.match(/@keyframes arrive\s*\{([\s\S]*?)\}\s*\}/)?.[1]).toMatch(/opacity:\s*0;\s*translate:\s*0 var\(--arrive-rise\);/);
  });

  /** The card picture morph (#393, spec #384): the pair moves over slow, arriving. */
  it('times the card picture morph with slow', () => {
    const css = readFileSync(GLOBALS, 'utf8').split('@media (prefers-reduced-motion: reduce)')[0];
    expect(css.match(/::view-transition-group\(\.picture-morph\)\s*\{([^}]*)\}/)?.[1]).toMatch(
      /animation-duration:\s*var\(--transition-duration-slow\);\s*animation-timing-function:\s*var\(--ease-out\)/,
    );
  });

  /** The page's own grey picture box covered the growing picture (#590). */
  it('puts the growing picture over the page, and the header and the consent bar over it', () => {
    const css = readFileSync(GLOBALS, 'utf8');
    const layer = (name: string) => Number(css.match(new RegExp(`::view-transition-group\\(${name}\\)\\s*\\{[^}]*z-index:\\s*(\\d+)`))?.[1]);
    expect(layer('\\.picture-morph')).toBeGreaterThan(0);
    expect(layer('site-header')).toBeGreaterThan(layer('\\.picture-morph'));
    expect(layer('consent-bar')).toBeGreaterThan(layer('\\.picture-morph'));
  });

  /**
   * The header is anchored in every motion mode (#338): on both pages it neither fades nor is covered.
   * Chromium matches only `:only-child` after a view-transition pseudo-element, never `:not(…)`, so the
   * anchor sits on the bare name, and its `!important` beats the global rule's less specific `(*)`.
   */
  it('keeps the header still under reduced motion too', () => {
    const css = readFileSync(GLOBALS, 'utf8').split('@media (prefers-reduced-motion: reduce)')[0];
    /** Every declaration block whose selector ends exactly in `selector` (a bare name skips its `:only-child`). */
    const rule = (selector: string) =>
      [...css.matchAll(new RegExp(`(?:^|[},\\s])${selector.replace(/[().]/g, '\\$&')}\\s*\\{([^}]*)\\}`, 'g'))]
        .map((match) => match[1])
        .join('');
    expect(css, 'a selector Chromium never matches').not.toMatch(/::view-transition-[a-z-]+\([^)]*\):not\(/);
    expect(rule('::view-transition-old(site-header)'), 'only the new image shows').toMatch(/display:\s*none/);
    expect(rule('::view-transition-new(site-header)'), 'the new image does not fade').toMatch(
      /animation-name:\s*none\s*!important/,
    );
    // To and from Home the header is on one side only and fades with the page.
    expect(rule('::view-transition-old(site-header):only-child'), 'the lone old image shows').toMatch(/display:\s*block/);
    expect(rule('::view-transition-new(site-header):only-child'), 'the lone new image fades').toMatch(
      /animation-name:\s*revert\s*!important/,
    );
  });

  it('leaves reduced motion to the global rule: no component carries its own', () => {
    const own = sourceFiles().filter(
      (path) =>
        !isTest(path) && !OWN_REDUCED_MOTION.includes(path)
        && /\bmotion-(?:reduce|safe):|prefers-reduced-motion/.test(withoutComments(readFileSync(path, 'utf8'))),
    );
    expect(own).toEqual([]);
  });
});
