import { describe, it, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { GET } from './route';
import { envelopeSchema } from '@/lib/api/schemas/common';
import { quizDefinitionSchema } from '@/lib/api/schemas/discovery';
import { SEGMENT_ROOT, pathSegments, resolveRoute } from '@/tests/route-tree';
import CatchAllNotFound from '@/app/[locale]/[...rest]/page';

describe('GET /api/quiz', () => {
  it('returns three questions whose options carry an id, a label in both languages and their filters', async () => {
    const res = await GET();
    const body = await res.json();
    expect(res.status).toBe(200);
    const result = envelopeSchema(quizDefinitionSchema).safeParse(body);
    expect(result.success, JSON.stringify(result.success ? null : result.error.issues)).toBe(true);
  });
});

describe('the scored quiz is gone (spec #365)', () => {
  it('has no submit route', () => {
    expect(existsSync('app/api/quiz/submit')).toBe(false);
  });

  it('answers /quiz with the 404: only the catch-all matches it, and it throws notFound()', () => {
    expect(resolveRoute(SEGMENT_ROOT, pathSegments('/vi/quiz', { stripLocale: true }))).toBeNull();
    expect(() => CatchAllNotFound()).toThrow();
  });
});
