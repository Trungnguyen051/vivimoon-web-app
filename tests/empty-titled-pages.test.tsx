import { describe, it, expect } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { locales } from '@/lib/i18n/config';
import { getDictionary, type Dictionary } from '@/lib/i18n/dictionaries';
import { catalog } from '@/lib/api/resources/catalog';
import { ACCESSORY_CATEGORIES } from '@/lib/products/accessory-categories';
import CollectionPage from '@/app/[locale]/collection/[slug]/page';
import StoresPage, { generateMetadata as storesMeta } from '@/app/[locale]/stores/page';
import PromotionsPage, { generateMetadata as promotionsMeta } from '@/app/[locale]/support/policies/promotions/page';
import ComplaintsPage, { generateMetadata as complaintsMeta } from '@/app/[locale]/support/policies/complaints/page';
import TermsPage, { generateMetadata as termsMeta } from '@/app/[locale]/support/policies/terms/page';
import PrivacyPage, { generateMetadata as privacyMeta } from '@/app/[locale]/support/policies/privacy/page';
import AccessoriesPage, { generateMetadata as accessoriesMeta } from '@/app/[locale]/collection/accessories/page';
import LoyaltyPage, { generateMetadata as loyaltyMeta } from '@/app/[locale]/loyalty/page';
import type { EmptyTitledPageProps as Props } from '@/components/layout/empty-titled-page';
import { SEGMENT_ROOT, resolveRoute } from './route-tree';

/**
 * The addresses the drawn header, footer and sign-in pop-up link to before their pages exist
 * (spec #326, "Empty titled pages"; ADR 0034; spec #343). Each is its title inside the Site
 * Shell and nothing else, at the address it keeps once it is designed.
 */
type SearchParams = Record<string, string | string[] | undefined>;
type EmptyPage = {
  path: string;
  Page: (props: Props) => Promise<React.ReactElement>;
  meta: (props: Props) => Promise<{ title?: unknown }>;
  title: (dict: Dictionary) => string;
};

const PAGES: EmptyPage[] = [
  { path: 'stores', Page: StoresPage, meta: storesMeta, title: (d) => d.emptyPages.stores },
  { path: 'support/policies/promotions', Page: PromotionsPage, meta: promotionsMeta, title: (d) => d.emptyPages.promotions },
  { path: 'support/policies/complaints', Page: ComplaintsPage, meta: complaintsMeta, title: (d) => d.emptyPages.complaints },
  // Linked from the sign-in pop-up's legal line (spec #343).
  { path: 'support/policies/terms', Page: TermsPage, meta: termsMeta, title: (d) => d.emptyPages.terms },
  { path: 'support/policies/privacy', Page: PrivacyPage, meta: privacyMeta, title: (d) => d.emptyPages.privacy },
  { path: 'collection/accessories', Page: AccessoriesPage, meta: accessoriesMeta, title: (d) => d.emptyPages.accessories },
  { path: 'loyalty', Page: LoyaltyPage, meta: loyaltyMeta, title: (d) => d.emptyPages.loyalty },
];

const props = (locale: string, searchParams: SearchParams = {}): Props => ({
  params: Promise.resolve({ locale }),
  searchParams: Promise.resolve(searchParams),
});

/** The page's own output is its heading and nothing else; the shell is the layout's. */
async function expectOnlyTitle(page: EmptyPage['Page'], p: Props, title: string) {
  const { container } = render(await page(p));
  expect(screen.getByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  expect(container.textContent).toBe(title);
  expect(container.querySelectorAll('a, button, img, p')).toHaveLength(0);
}

describe('the empty titled pages', () => {
  it.each(PAGES)('/$path resolves to its own fixed route', ({ path }) => {
    // Static, so `collection/accessories` is not the `[slug]` Listing asking the catalogue.
    expect(resolveRoute(SEGMENT_ROOT, path.split('/'))).toEqual({ viaDynamic: false });
  });

  it('render their title as the page heading and the document title, in every locale', async () => {
    for (const locale of locales) {
      const dict = getDictionary(locale);
      for (const { path, Page, meta, title } of PAGES) {
        expect(title(dict).trim(), `${locale} ${path}`).not.toBe('');
        await expectOnlyTitle(Page, props(locale), title(dict));
        expect(await meta(props(locale))).toEqual({ title: title(dict) });
        cleanup();
      }
    }
  });

  it('404 under a locale that does not exist', async () => {
    for (const { Page, meta } of PAGES) {
      await expect(Page(props('fr'))).rejects.toThrow();
      await expect(meta(props('fr'))).rejects.toThrow();
    }
  });
});

describe('the accessory page', () => {
  it('declares the three drawn categories', () => {
    expect(ACCESSORY_CATEGORIES.map((id) => [id, getDictionary('vi').accessoryCategories[id]])).toEqual([
      ['lens-solution', 'Nước ngâm lens'],
      ['eye-drops', 'Nước nhỏ mắt'],
      ['case-and-tools', 'Hộp & dụng cụ'],
    ]);
  });

  it("titles itself with the category's label in every locale", async () => {
    for (const locale of locales) {
      const labels = getDictionary(locale).accessoryCategories;
      for (const id of ACCESSORY_CATEGORIES) {
        const p = () => props(locale, { category: id });
        await expectOnlyTitle(AccessoriesPage, p(), labels[id]);
        expect(await accessoriesMeta(p())).toEqual({ title: labels[id] });
        cleanup();
      }
    }
  });

  it.each<[string, SearchParams]>([
    ['missing', {}],
    ['empty', { category: '' }],
    ['unknown', { category: 'sunglasses' }],
    ['repeated', { category: ['eye-drops', 'eye-drops'] }],
  ])('falls back to "Phụ kiện" when the category is %s, in every locale', async (_, searchParams) => {
    expect(getDictionary('vi').emptyPages.accessories).toBe('Phụ kiện');
    for (const locale of locales) {
      const fallback = getDictionary(locale).emptyPages.accessories;
      await expectOnlyTitle(AccessoriesPage, props(locale, searchParams), fallback);
      expect(await accessoriesMeta(props(locale, searchParams))).toEqual({ title: fallback });
      cleanup();
    }
  });
});

describe('the collection route beside it', () => {
  it('still opens a real collection through [slug]', async () => {
    expect(resolveRoute(SEGMENT_ROOT, ['collection', 'all-lenses'])).toEqual({ viaDynamic: true });
    expect(await catalog.getCollection('all-lenses')).not.toBeNull();
  });

  it('still 404s on an unknown collection', async () => {
    await expect(CollectionPage({ ...props('vi'), params: Promise.resolve({ locale: 'vi', slug: 'nope' }) }))
      .rejects.toThrow();
  });

  it('gains no "accessories" Collection in the catalogue', async () => {
    expect(await catalog.getCollection('accessories')).toBeFalsy();
  });
});
