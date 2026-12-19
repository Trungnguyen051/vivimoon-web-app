import { existsSync, readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import { isTest, sourceFiles } from './source-files';

/**
 * Google and Apple sign-in are not drawn (ADR 0035): their routes and mock stay for later, and
 * nothing in the app calls them (spec #343). The routes' own tests call them, so tests are exempt.
 */
const ROUTES = ['app/api/auth/google/route.ts', 'app/api/auth/apple/route.ts'];
const CALL = /\/api\/auth\/(google|apple)\b/;

describe('Google and Apple sign-in', () => {
  it('keeps both routes', () => {
    for (const route of ROUTES) expect(existsSync(route), route).toBe(true);
  });

  it('is called by nothing in the app', () => {
    const callers = sourceFiles().filter((path) => !isTest(path) && CALL.test(readFileSync(path, 'utf8')));
    expect(callers).toEqual([]);
  });
});
