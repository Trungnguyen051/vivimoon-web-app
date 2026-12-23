import { describe, it, expect } from 'vitest';
import { faqEntrySchema, policyNameSchema, policySchema } from './support';
import { faqEntries } from '@/content/mock/support';
import { policies } from '@/content/mock/policies';

const entry = {
  slug: 'x',
  question: { vi: 'a', en: 'a' },
  answer: { vi: [{ id: 'a', text: 'a' }], en: [{ id: 'a', text: 'a' }] },
  links: [],
};

describe('support schemas', () => {
  /**
   * The fixtures are the only place a FAQ Entry is authored, so a typo there is the
   * failure this guards — not a hypothetical caller. Validating the real data is the
   * whole point; a test over a hand-built object only proves zod works.
   */
  it('accepts every authored FAQ Entry', () => {
    for (const authored of faqEntries) {
      const parsed = faqEntrySchema.safeParse(authored);
      expect(parsed.success, `${authored.slug}: ${parsed.error?.issues[0]?.message}`).toBe(true);
    }
  });

  it('gives every FAQ Entry a distinct slug', () => {
    const slugs = faqEntries.map((e) => e.slug);
    expect(slugs).toEqual([...new Set(slugs)]);
  });

  it('rejects an answer whose paragraphs or links share an id', () => {
    const paragraph = entry.answer.vi[0];
    const link = { id: 'a', href: '/orders/track', label: { vi: 'a', en: 'a' } };
    const accepts = (change: object) => faqEntrySchema.safeParse({ ...entry, ...change }).success;
    expect(accepts({ answer: { vi: [paragraph, { ...paragraph, id: 'b' }], en: [paragraph] }, links: [link, { ...link, id: 'b' }] })).toBe(true);
    expect(accepts({ answer: { vi: [paragraph, paragraph], en: [paragraph] } })).toBe(false);
    expect(accepts({ links: [link, link] })).toBe(false);
  });

  it('rejects an answer link that is not an app-relative path', () => {
    const link = (href: string) => ({ ...entry, links: [{ id: 'a', href, label: { vi: 'a', en: 'a' } }] });
    expect(faqEntrySchema.safeParse(link('https://example.com')).success).toBe(false);
    expect(faqEntrySchema.safeParse(link('orders/track')).success).toBe(false);
    expect(faqEntrySchema.safeParse(link('/orders/track')).success).toBe(true);
  });

  /**
   * A fixture that hardcoded `/vi/...` would walk an English reader into the
   * Vietnamese storefront, and the page already supplies the locale.
   */
  it('rejects an answer link that carries a locale prefix', () => {
    const link = (href: string) => ({ ...entry, links: [{ id: 'a', href, label: { vi: 'a', en: 'a' } }] });
    expect(faqEntrySchema.safeParse(link('/vi/support')).success).toBe(false);
    expect(faqEntrySchema.safeParse(link('/en/support')).success).toBe(false);
  });
});

describe('Policies', () => {
  it('accepts every authored Policy, one for each name', () => {
    for (const policy of policies) {
      const parsed = policySchema.safeParse(policy);
      expect(parsed.success, `${policy.name}: ${parsed.error?.issues[0]?.message}`).toBe(true);
    }
    expect(policies.map((policy) => policy.name)).toEqual(policyNameSchema.options);
  });

  it('rejects a body whose blocks share an id, or with a block of no known kind', () => {
    const body = (...blocks: unknown[]) => ({ name: 'terms', title: { vi: 'a', en: 'a' }, body: { vi: blocks, en: blocks } });
    const text = { id: 'a', kind: 'paragraph', text: 'x\ny' };
    expect(policySchema.safeParse(body(text)).success).toBe(true);
    expect(policySchema.safeParse(body(text, text)).success).toBe(false);
    expect(policySchema.safeParse(body({ ...text, kind: 'html' })).success).toBe(false);
    expect(policySchema.safeParse(body()).success).toBe(false);
  });
});
