import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { isStory, isTest, sourceFiles } from './source-files';

/**
 * Search and the accessory page take their tab title from the query, and Next 16.3.1 keeps the title a `<Link>` loads ahead
 * under a key without the query (`getSegmentVaryPathForRequest`): the next move to that page, by any link or `router.push`,
 * shows that title (#563). So no link to them loads ahead. It costs no speed: neither page has a `loading.tsx`, so only the title was.
 * Next 16.5.3 keeps the query in the key: after that upgrade, check in a browser and delete this file with the `prefetch`es it asks for.
 */
const ADDRESS = 'searchHref|menuValueHref|menuGroupHref|hrefFor';

/** The opening tags of the links to one of these addresses. A `>` that ends an arrow (`=>`) does not end the tag. */
const linksIn = (source: string) =>
  [...source.matchAll(/<(?:Link|TabLink)\b(?:=>|[^>])*>/g)].map(([tag]) => tag).filter((tag) => new RegExp(`href=\\{(?:${ADDRESS})\\(`).test(tag));

describe('pages titled by their query', () => {
  it('are loaded ahead by no link', () => {
    const links = sourceFiles().filter((path) => !isTest(path) && !isStory(path))
      .flatMap((path) => linksIn(readFileSync(path, 'utf8')).map((tag) => ({ path, tag })));
    // Six files hold them today: a pattern that stops matching must not pass.
    expect(new Set(links.map(({ path }) => path)).size).toBeGreaterThanOrEqual(6);
    expect(links.filter(({ tag }) => !tag.includes('prefetch={false}')).map(({ path }) => path)).toEqual([]);
  });
});
