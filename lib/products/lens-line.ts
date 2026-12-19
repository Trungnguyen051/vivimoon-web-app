/** A Dòng lens id: the two lines the product list's Dòng lens filter offers. */
export type LensLine = 'moisture' | 'breathable';

/**
 * A lens's Dòng lens, read off its material; undefined for a material no line covers. Cards,
 * cart lines and line titles name a lens by it.
 *
 * This mapping is a claim about Vivimoon's own products rather than something derivable from
 * the catalog (moved here from the deleted menu list, spec #365).
 */
export function lensLineOf(material: string | undefined): LensLine | undefined {
  switch (material) {
    case 'Hydrogel': return 'moisture';
    case 'Silicone Hydrogel': return 'breathable';
    default: return undefined;
  }
}
