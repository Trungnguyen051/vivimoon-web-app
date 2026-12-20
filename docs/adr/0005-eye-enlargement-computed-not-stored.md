# Eye Enlargement is computed at the point of use, never stored on `ProductSpecs`

**Status:** retired by [ADR-0037](0037-the-product-page-shows-what-figma-draws-one-buy-box-serves-four-places.md), which retired the comparison, the band's only caller; the computation was deleted in #381. The text stays as the rule if the band is ever drawn again.

The client-scope spec contradicts itself: one section says `ProductSpecs` is unchanged for M4, another implies Eye Enlargement is a new field on it. Resolved by making the band a pure function of a product's `diameter` (`eyeEnlargementBand()`), called only where it's needed — the Comparison Matrix builder — so `productSpecsSchema` genuinely stays untouched and the value can never drift from its own derivation. The banding thresholds are adjustable in one file (`lib/products/eye-enlargement.ts`) as a data edit, not a schema or selector change.
