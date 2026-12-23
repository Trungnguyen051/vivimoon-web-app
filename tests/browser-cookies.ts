/**
 * `next/headers` for a test that renders a page: the server reads the cookies this browser holds, as its next request would send them.
 * Used as `vi.mock('next/headers', () => import('@/tests/browser-cookies'))`.
 */
export const cookies = async () => {
  const jar = new Map(document.cookie.split('; ').map((pair) => [pair.slice(0, pair.indexOf('=')), pair.slice(pair.indexOf('=') + 1)]));
  return {
    get: (name: string) => {
      const value = jar.get(name);
      return value === undefined ? undefined : { name, value };
    },
    has: (name: string) => jar.has(name),
  };
};
