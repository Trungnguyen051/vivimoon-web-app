import { describe, it, expect } from 'vitest';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isStory, isTest, sourceFiles, withoutComments } from './source-files';
import nextConfig from '../next.config';

/** An address into `public/` written as text: one of its folders, or any picture or film at the site's root. */
const publicFolders = readdirSync('public', { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
const PUBLIC_ADDRESS = new RegExp(`['"\`(]/(?:(?:${publicFolders.join('|')})/|[^'"\`()\\s]*\\.(?:svg|png|jpe?g|webp|avif|gif|mp4|webm)\\b)[^'"\`)]*`, 'g');
const namesPublicFile = (source: string) => withoutComments(source).match(PUBLIC_ADDRESS) ?? [];

/** `<Image … />` and `<FadeImage … />` tags, and how many openings were found — they differ when a tag resists this match. */
function imageTags(source: string) {
  return {
    // Whitespace after the tag name is required, so that a mention of the component in
    // prose — this file's own failure messages, for one — is not parsed as a tag.
    tags: source.match(/<(?:Fade)?Image\s[^>]*?\/>/g) ?? [],
    openings: (source.match(/<(?:Fade)?Image\s/g) ?? []).length,
  };
}

/** The `fill` prop, not the word anywhere in the tag — `className="fill-current"` is not it. */
const usesFill = (tag: string) => /\sfill(\s|=|\/|>|$)/.test(tag);

/** Who draws with `next/image` itself, and why: a logo, an icon or drawn decoration is no content picture (spec #585). */
const DIRECT: Record<string, string> = {
  'components/layout/fade-image.tsx': 'the shared picture part itself',
  'components/layout/logo.tsx': 'the logo',
  'components/layout/footer.tsx': 'the social icons and the trade ministry badge',
  'components/layout/facet-value.tsx': 'a colour swatch, 20px high',
  'components/commerce/collection-filters.tsx': 'a colour swatch, 16px',
  'components/commerce/listing-frame.tsx': 'the icons of the three picture views',
  'components/commerce/power-box.tsx': 'the eyes icon beside the title',
  'components/commerce/club-reasons.tsx': 'the icon of each reason',
  'components/commerce/radio-card.tsx': 'the logo of a way to pay',
  'components/commerce/voucher-ticket.tsx': 'the drawn stub of the ticket',
  'components/commerce/member-card.tsx': 'the drawn crown on the card',
  'components/ui/tier.tsx': "a tier's badge, icon and shine",
  'app/[locale]/checkout/success/success-view.tsx': 'the check, copy and social icons',
  'components/commerce/category-grid.tsx': 'the drawn lens over each occasion tile; the tiles use FadeImage',
  'components/commerce/tv-carousel.tsx': 'the drawn leaves behind the Knowledge band; the clips use FadeImage',
  'components/commerce/featured-lens-carousel.tsx': 'the drawn leaves behind the band; the slides use FadeImage',
};

/**
 * The optimizer is what makes every `sizes` prop in the codebase mean anything
 * (ADR-0014). Turning it back off would silently return the site to shipping
 * full-size assets to phones, with no test or type failing — only the bytes change.
 */
describe('image pipeline', () => {
  it('leaves Next image optimization enabled', () => {
    expect(nextConfig.images?.unoptimized).not.toBe(true);
  });

  /**
   * A fill image has no intrinsic width, so without `sizes` Next assumes `100vw` and
   * picks its largest candidate — close to shipping the unoptimized file again.
   */
  it('gives every fill image a sizes prop', () => {
    const offenders = sourceFiles().flatMap((path) =>
      imageTags(readFileSync(path, 'utf8')).tags
        .filter((tag) => usesFill(tag) && !tag.includes('sizes='))
        .map(() => path),
    );

    expect(offenders, `fill <Image> without sizes in:\n${offenders.join('\n')}`).toEqual([]);
  });

  /**
   * An image path is a string, so renaming an asset and missing one call site ships a
   * broken image with the typecheck and every test still green — which is how a
   * reference to a `placeholder.png` that never existed survived unnoticed.
   */
  it('points every image path at a file that exists', () => {
    const missing = sourceFiles().flatMap((path) => {
      const refs = readFileSync(path, 'utf8').match(/['"`]\/images\/[^'"`$]+?\.(?:png|jpe?g|webp|avif|svg)['"`]/g) ?? [];
      return refs
        .map((ref) => ref.slice(1, -1))
        .filter((ref) => !existsSync(join('public', ref)))
        .map((ref) => `${path}: ${ref}`);
    });

    expect(missing, `image paths with no file:\n${missing.join('\n')}`).toEqual([]);
  });

  /**
   * The check above reads tags with a regex that stops at the first `>`, so a prop
   * containing one — `priority={i > 0}`, `onLoad={() => …}` — hides its whole tag and
   * the check passes while seeing nothing. Rather than leave that silent, every
   * opening must be one this can read.
   */
  it('can read every Image tag it is supposed to check', () => {
    const unreadable = sourceFiles().filter((path) => {
      const { tags, openings } = imageTags(readFileSync(path, 'utf8'));
      return tags.length !== openings;
    });

    expect(unreadable, `<Image> tags the sizes check cannot parse in:\n${unreadable.join('\n')}`).toEqual([]);
  });

  /** No content picture pops in (spec #585): it goes through `FadeImage`. An import of a type alone draws nothing. */
  it('draws every content picture with FadeImage', () => {
    const drawsItself = /import\s+(?!type\b)[^;]*?from ['"]next\/image['"]/;
    const direct = sourceFiles().filter((path) => !isTest(path) && !isStory(path) && drawsItself.test(withoutComments(readFileSync(path, 'utf8'))));

    expect(direct.sort(), 'use FadeImage, or give the reason in DIRECT').toEqual(Object.keys(DIRECT).sort());
  });

  /**
   * Only an imported picture gets a fingerprint in its name, and so a year in the browser; an address as text is asked
   * for again (#583). `content/mock` stands in for the backend, whose pictures come as addresses.
   */
  it('imports every picture our own code names', () => {
    const own = sourceFiles().filter((path) => !isTest(path) && !isStory(path) && !/^(content\/mock|stories|tests|scripts)\//.test(path));
    const offenders = [...own, 'app/globals.css'].flatMap((path) => namesPublicFile(readFileSync(path, 'utf8')).map((address) => `${path}: ${address.slice(1)}`));

    expect(offenders, `import these from '@/assets/…' instead:\n${offenders.join('\n')}`).toEqual([]);
  });

  it('knows an address into public/ from an import, a page and a full address', () => {
    for (const address of ["'/Logo-black.svg'", '`/tier/icon-${tier}.svg`', "'/images/'", '"bg-[url(/images/x.png)]"']) expect(namesPublicFile(address), address).toHaveLength(1);
    for (const other of ["'@/assets/Logo-black.svg'", "'/vi/products'", '`${site}/share.png`', '  // `/x.png`']) expect(namesPublicFile(other), other).toEqual([]);
  });

  /** The data's pictures cannot be imported, so their folders carry a lifetime of their own. */
  it("gives the folders of the data's pictures and films a lifetime", async () => {
    const rules = await nextConfig.headers!();
    for (const folder of publicFolders) {
      const rule = rules.find(({ source }) => source === `/${folder}/:path*`);
      expect(rule?.headers, folder).toEqual([{ key: 'Cache-Control', value: expect.stringMatching(/^public, max-age=[1-9]\d*/) }]);
    }
  });
});
