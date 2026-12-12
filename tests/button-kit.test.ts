import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { withoutComments } from './source-files';

/**
 * Button is vendored from the shadcn registry (ADR-0016) and restyled to the Figma kit's
 * Button set (#271): `variant` solid/outline/link × `tone` gold/black/white/red × `size` lg/sm.
 * A fresh `shadcn add button` would paste the registry version back over it and drop every
 * kit look at once; the `tone` axis is the part the registry never has, so it is what this holds.
 * Read without comments, so a registry paste that kept a similar comment cannot pass.
 */
describe('Button keeps the kit options', () => {
  const source = withoutComments(readFileSync('components/ui/button.tsx', 'utf8'));

  it('has the tone axis with all four kit tones', () => {
    expect(source).toMatch(/\btone: \{ gold: "", black: "", white: "", red: "" \}/);
  });

  it('has the solid, outline and link variants', () => {
    for (const variant of ['solid', 'outline', 'link']) {
      expect(source).toMatch(new RegExp(`^\\s+${variant}: `, 'm'));
    }
  });
});
