import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import ts from 'typescript';
import { render, screen } from '@testing-library/react';
import { locales } from '@/lib/i18n/config';
import { getDictionary } from '@/lib/i18n/dictionaries';
import StoresPage from '@/app/[locale]/stores/page';
import { SEGMENT_ROOT } from './route-tree';
import { sourceFiles } from './source-files';

/**
 * The page change (#338, spec #326): every page under the locale segment returns its content
 * inside the one `PageTransition`, or it changes with a hard cut. Walks the real route tree, as
 * the link guards do, and reads each page's source, since jsdom has no view transitions to see.
 */
const WRAPPER = 'PageTransition';

function parse(path: string): ts.SourceFile {
  return ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
}

/** `@/x` and `./x` as a file on disk. */
function moduleFile(from: string, specifier: string): string {
  const base = specifier.startsWith('@/') ? specifier.slice(2) : resolve(dirname(from), specifier);
  return `${base}.tsx`;
}

/** What a function returns from its own body: a callback's returns (a `.map` row) are its own. */
function ownReturns(fn: ts.FunctionLikeDeclaration): ts.Expression[] {
  const found: ts.Expression[] = [];
  const visit = (node: ts.Node) => {
    if (node !== fn && ts.isFunctionLike(node)) return;
    if (ts.isReturnStatement(node) && node.expression) found.push(node.expression);
    ts.forEachChild(node, visit);
  };
  visit(fn);
  return found;
}

const unwrap = (e: ts.Expression): ts.Expression => (ts.isParenthesizedExpression(e) ? unwrap(e.expression) : e);
const containsJsx = (node: ts.Node): boolean =>
  ts.isJsxElement(node) || ts.isJsxSelfClosingElement(node) || ts.isJsxFragment(node) || !!ts.forEachChild(node, containsJsx);
const isWrapped = (e: ts.Expression) => {
  const root = unwrap(e);
  // Signed out, an account page draws nothing for the account layout to take its place, so there is nothing to fade (#612).
  if (ts.isJsxSelfClosingElement(root)) return root.tagName.getText() === 'SessionEnded';
  return ts.isJsxElement(root) && root.openingElement.tagName.getText() === WRAPPER;
};

/**
 * Every function declaration in the module that renders, and whether each returns through the
 * wrapper. A page that takes its default from elsewhere (`export { default } from`, or a factory
 * such as `emptyTitledPage`) is answered by that module.
 */
function renderers(path: string): { name: string; wrapped: boolean }[] {
  const source = parse(path);
  const found: { name: string; wrapped: boolean }[] = [];
  const followed: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isFunctionDeclaration(node)) {
      const jsx = ownReturns(node).filter(containsJsx);
      if (jsx.length) found.push({ name: node.name?.text ?? 'default', wrapped: jsx.every(isWrapped) });
    }
    // `export { default } from './profile/page'`
    if (ts.isExportDeclaration(node) && node.moduleSpecifier && ts.isStringLiteral(node.moduleSpecifier)) {
      followed.push(node.moduleSpecifier.text);
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  if (found.length === 0) {
    // `const { Page } = emptyTitledPage(…)`: the factory's module renders it.
    for (const statement of source.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier)) continue;
      const names = statement.importClause?.namedBindings;
      if (names && ts.isNamedImports(names) && names.elements.some((n) => new RegExp(`\\}\\s*=\\s*${n.name.text}\\(`).test(source.text))) {
        followed.push(statement.moduleSpecifier.text);
      }
    }
  }
  return [...found, ...(found.length ? [] : followed.flatMap((specifier) => renderers(moduleFile(path, specifier))))];
}

const pages = sourceFiles(SEGMENT_ROOT).filter((path) => path.endsWith('/page.tsx'));

/**
 * The catch-all only throws `notFound()` (#73), and the old sign-in addresses only redirect (#354):
 * they never render, so there is nothing to fade.
 */
const rendersNothing = (path: string) => /\):\s*(?:never|Promise<never>)\s*\{/.test(readFileSync(path, 'utf8'));

describe('every page goes through the page transition', () => {
  it('finds the pages', () => {
    expect(pages.length).toBeGreaterThan(30);
  });

  it.each(pages.filter((path) => !rendersNothing(path)))('%s', (path) => {
    const found = renderers(path);
    expect(found.length, `no rendering function found for ${path}`).toBeGreaterThan(0);
    expect(found.filter((f) => !f.wrapped).map((f) => f.name), `returns outside <${WRAPPER}>`).toEqual([]);
  });
});

describe('a page inside the wrapper', () => {
  /** Renders on the installed React with no view transitions, which is what proves the bump (#327). */
  it.each(locales)('renders in %s', async (locale) => {
    render(await StoresPage({ params: Promise.resolve({ locale }), searchParams: Promise.resolve({}) }));
    expect(screen.getByRole('heading', { level: 1, name: getDictionary(locale).emptyPages.stores })).toBeInTheDocument();
  });
});
