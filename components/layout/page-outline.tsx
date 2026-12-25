'use client';
import { createContext, use, type ReactNode } from 'react';

const Outline = createContext<ReactNode>(null);

/**
 * For a loading screen that shows something the layout above it has read: Next gives a `loading.tsx` no parameters. The layout hands the
 * drawn outline over, and the loading screen takes it with `usePageOutline`.
 *
 * @summary Hands an outline from a layout to the loading screen below it; an outline that needs no read goes in `loading.tsx` itself.
 */
export function PageOutline({ outline, children }: { outline: ReactNode; children: ReactNode }) {
  return <Outline value={outline}>{children}</Outline>;
}

/** The outline the layout above has drawn. */
export const usePageOutline = () => use(Outline);
