import { describe, it, expect } from 'vitest';
import { featuredLensSchema, quizDefinitionSchema, tvTagSchema } from './discovery';

const question = (id: string) => ({
  id,
  prompt: { vi: 'Bạn tìm lens tông màu gì?', en: 'Which colour tone?' },
  options: [
    { id: `${id}-a`, label: { vi: 'Nâu, đen', en: 'Brown, black' }, filters: [{ group: 'color', option: 'brown' }, { group: 'color', option: 'black' }] },
    { id: `${id}-b`, label: { vi: 'Lens cận', en: 'Prescription' }, filters: [] },
  ],
});
const valid = { questions: [question('q1'), question('q2'), question('q3')] };

describe('quizDefinitionSchema (spec #365)', () => {
  it('accepts three questions whose options carry an id, a label in both languages and their filters, possibly none', () => {
    expect(quizDefinitionSchema.parse(valid).questions).toHaveLength(3);
  });

  it('holds exactly three questions', () => {
    expect(() => quizDefinitionSchema.parse({ questions: valid.questions.slice(0, 2) })).toThrow();
    expect(() => quizDefinitionSchema.parse({ questions: [...valid.questions, question('q4')] })).toThrow();
  });

  it('rejects a question with fewer than two options', () => {
    expect(() => quizDefinitionSchema.parse({ questions: [{ ...question('q1'), options: [question('q1').options[0]] }, question('q2'), question('q3')] })).toThrow();
  });

  it('rejects a filter naming a group the Listing does not have', () => {
    const bad = structuredClone(valid);
    (bad.questions[0].options[0].filters[0] as { group: string }).group = 'brand';
    expect(() => quizDefinitionSchema.parse(bad)).toThrow();
  });

  it('rejects an option without its filters: there is no scoring to fall back on', () => {
    const bad = structuredClone(valid);
    delete (bad.questions[0].options[1] as { filters?: unknown }).filters;
    expect(() => quizDefinitionSchema.parse(bad)).toThrow();
  });

  it('takes a swatch only as a #rrggbb colour, the one thing the dot can draw', () => {
    const withSwatch = (swatch: string) => {
      const q = structuredClone(valid);
      (q.questions[0].options[0] as { swatches?: string[] }).swatches = [swatch];
      return q;
    };
    expect(quizDefinitionSchema.parse(withSwatch('#7b553a'))).toBeTruthy();
    expect(() => quizDefinitionSchema.parse(withSwatch('brown'))).toThrow();
  });
});

describe('tvTagSchema (#380, ADR-0041)', () => {
  const label = { vi: 'Màu nâu', en: 'Brown' };

  it('takes a tag with no colour: the card draws it grey', () => {
    expect(tvTagSchema.parse({ label })).toEqual({ label });
  });

  it('takes the colour its text and fill are drawn in, each a #rrggbb colour', () => {
    const tinted = { label, color: { text: '#6a5115', background: '#e8dfcd' } };
    expect(tvTagSchema.parse(tinted)).toEqual(tinted);
    expect(() => tvTagSchema.parse({ label, color: { ...tinted.color, text: 'brown' } })).toThrow();
    expect(() => tvTagSchema.parse({ label, color: { ...tinted.color, background: '#e8dfc' } })).toThrow();
  });

  it('refuses one colour without the other: a tinted tag needs both to be drawn', () => {
    expect(() => tvTagSchema.parse({ label, color: { text: '#6a5115' } })).toThrow();
    expect(() => tvTagSchema.parse({ label, color: { background: '#e8dfcd' } })).toThrow();
  });
});

describe('featuredLensSchema (#531, ADR-0041)', () => {
  const { lensImage } = featuredLensSchema.shape;

  it('takes a lens with no lens picture: the slide draws none', () => {
    expect(lensImage.parse(undefined)).toBeUndefined();
  });

  it('refuses an empty lens picture, which would draw an empty box', () => {
    expect(() => lensImage.parse('')).toThrow();
  });
});
