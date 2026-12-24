/**
 * The first value of a search param.
 *
 * A repeated param arrives as an array — `?q=lens&q=lens` is one link clicked twice, and
 * a shopper can type it by hand. The first value wins, as elsewhere in the repo.
 *
 * Shared because the alternative is each page remembering: a page that declares
 * `q?: string` and calls `.trim()` on it type-checks, renders fine every time anyone
 * tries it, and throws a 500 the first time a param repeats.
 */
export function firstParam(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? raw[0] : raw;
}

/**
 * A search param given exactly once, or undefined.
 *
 * Use it over `firstParam` only where the spec says a repeat counts as absent: a param
 * that names one thing, for which `?category=a&category=a` is malformed (spec #326).
 */
export function soleParam(raw: string | string[] | undefined): string | undefined {
  return Array.isArray(raw) ? undefined : raw;
}

/** The browser's search params as a page receives them, a repeated one by its first value. */
export const paramsOf = (search: Pick<URLSearchParams, 'keys' | 'get'>): Record<string, string> =>
  Object.fromEntries(Array.from(search.keys(), (key) => [key, search.get(key) ?? '']));
