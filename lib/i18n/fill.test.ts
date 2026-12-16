import { describe, it, expect, vi, afterEach } from 'vitest';
import { fill } from './fill';

afterEach(() => vi.unstubAllEnvs());

describe('fill', () => {
  it('fills one value', () => expect(fill('{count} products', { count: '3' })).toBe('3 products'));
  it('fills several values', () => expect(fill('{a} of {b}', { a: 1, b: 2 })).toBe('1 of 2'));
  it('fills every occurrence of a repeated placeholder', () =>
    expect(fill('{n} then {n}', { n: 7 })).toBe('7 then 7'));
  it('accepts a number, including zero', () => expect(fill('{n} left', { n: 0 })).toBe('0 left'));
  it('does not re-scan a value that contains braces', () => {
    expect(fill('Results for {q} in {c}', { q: '{c}', c: 'x' })).toBe('Results for {c} in x');
    expect(fill('Hi {name}', { name: '{name}' })).toBe('Hi {name}');
  });

  describe('outside production', () => {
    it('throws on a name the template does not have', () =>
      expect(() => fill('{a}', { a: 1, b: 2 })).toThrow(/"\{a\}".*\{b\}/));
    it('throws on a placeholder with no value', () =>
      expect(() => fill('{a} {b}', { a: 1 })).toThrow(/\{b\}.*"\{a\} \{b\}"/));
  });

  describe('in production', () => {
    it('ignores a name the template does not have', () => {
      vi.stubEnv('NODE_ENV', 'production');
      expect(fill('{a}', { a: 1, b: 2 })).toBe('1');
    });
    it('leaves an unfilled placeholder as written', () => {
      vi.stubEnv('NODE_ENV', 'production');
      expect(fill('{a} {b}', { a: 1 })).toBe('1 {b}');
    });
  });
});
