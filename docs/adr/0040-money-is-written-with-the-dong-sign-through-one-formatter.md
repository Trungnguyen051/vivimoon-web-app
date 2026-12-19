# Money is written with the đồng sign (₫) through one formatter, whatever a frame writes

**Status:** accepted. Decided by the owner on 19 December 2026, during the build of the sign-in pop-up and account menu (spec #343, ticket #350); recorded on #311.

The Finalize UI frames are not consistent about the currency symbol. Most money on the site is rendered by `formatPrice`, which writes the đồng sign "₫". The Account Menu frames (for example `1290:26723`) write the plain letter "đ" after the amount. The restyle's standing rule is to build what each frame draws, with its text as written, so the question came up in #350 and would come up again in every area that shows money: cart, checkout, order history, vouchers, loyalty.

We considered:
- Following each frame's text literally. Money would then look different from one screen to the next, and every money string would need its own formatting, against the standard that money goes through one formatter.
- Changing the formatter to write "đ" everywhere. One frame family is thin evidence for a sitewide change, and "₫" is the currency's own sign.

We chose:
- **Every amount of money is written by `formatPrice`, with "₫".** A frame that writes "đ", or places the symbol differently, is not followed for the symbol.
- **This is the one standing exception to literal Figma text.** Everything else in a frame's text is still built as written.

Consequences:
- An implementer who sees "đ" in a frame builds "₫" and does not raise it again; the evidence reviewer does not fail it.
- If the designer later asks for "đ" sitewide, it is a one-line change in `formatPrice` plus regenerated screenshots, and this ADR is amended.
- The mismatch stays on the designer gap list (#311) so the frames can be corrected.
