import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { sourceFiles, isVendored, isTest, isStory } from './source-files';

/**
 * An icon-only control has no visible text, so its `aria-label` is the whole accessible
 * name. A literal one is therefore untranslatable copy: the Vietnamese storefront used
 * to announce "Previous slide", "Go to slide 1" and "Language" in English (#64). A label
 * built from the dictionary interpolates one, so a literal in any spelling is the bug.
 */
describe('control labels', () => {
  it('builds every aria-label from the dictionary, not a literal', () => {
    // Vendored shadcn primitives keep an English default and take a prop for the real
    // name — `SheetContent`/`DialogContent` take `closeLabel`, `Breadcrumb` an
    // `aria-label` — so they stay close to upstream and regenerable. This holds their
    // call sites instead.
    const literals = sourceFiles()
      .filter((path) => !isVendored(path) && !isTest(path))
      .flatMap((path) => {
        // A literal in any of its JSX spellings: "x", {'x'}, {"x"} and {`x`} with nothing
        // interpolated. Only the last of those looks like an expression; all four are copy.
        const found = readFileSync(path, 'utf8')
          .match(/aria-label=(?:"[^"]+"|\{\s*(?:'[^']+'|"[^"]+"|`[^`$]+`)\s*\})/g) ?? [];
        return found.map((label) => `${path}: ${label}`);
      });

    expect(literals, `hardcoded aria-label:\n${literals.join('\n')}`).toEqual([]);
  });

  /**
   * The same rule one layer in. A vendored primitive may keep an English default — the
   * comment above says why — but only where a prop can replace it. Copy written straight
   * into the markup has no such escape, so it reaches a Vietnamese storefront in English
   * and no call site can do anything about it.
   *
   * `DialogFooter` rendered a literal "Close" this way and `BreadcrumbEllipsis` a literal
   * "More" (#100). Both were invisible to the guard above, which only reads `aria-label`.
   * The footer went, since nothing called it; the ellipsis took a `moreLabel` prop, since
   * removing a breadcrumb's overflow affordance is a different decision from removing an
   * unused footer. It is worth saying plainly that the ellipsis is unreachable too — #100
   * chose the fate of three components, and this was not among them.
   *
   * Matching is anchored on the closing `</`, which is what separates a text child from
   * type syntax: `Props<A> extends Base<B>` puts a letter after its `<`, never a slash.
   * All four spellings of a literal are copy, as above — the bare form and the three
   * brace-wrapped ones — and `title`, `placeholder` and `alt` carry copy just as surely.
   */
  it('leaves no copy written into a vendored primitive', () => {
    const SPELLINGS = [
      // A text child across lines: `>Close</`. Punctuation and digits are copy too, and
      // `{` is excluded at the head so `{moreLabel}` — an expression — is not a literal.
      />\s*([^<>{}\s][^<>{}]*?)\s*<\//g,
      // The same child, brace-wrapped: {'Close'}, {"Close"}, {`Close`}.
      />\s*\{\s*(?:'([^']+)'|"([^"]+)"|`([^`$]+)`)\s*\}\s*<\//g,
      // Attributes a shopper reads, in the same four spellings the guard above accepts.
      /\b(?:title|placeholder|alt)=(?:"([^"]+)"|\{\s*(?:'([^']+)'|"([^"]+)"|`([^`$]+)`)\s*\})/g,
    ];

    const literals = sourceFiles()
      .filter((path) => isVendored(path) && !isTest(path) && !isStory(path))
      .flatMap((path) => {
        const source = readFileSync(path, 'utf8');
        return SPELLINGS.flatMap((spelling) =>
          [...source.matchAll(spelling)].map((match) => {
            const copy = match.slice(1).find(Boolean) ?? match[0];
            return `${path}: ${JSON.stringify(copy)}`;
          })
        );
      });

    expect(literals, `copy with no prop to replace it:\n${literals.join('\n')}`).toEqual([]);
  });
});
