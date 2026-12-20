# The read may carry optional display-only fields a frame needs; the front end derives none

**Status:** accepted. Decided by the owner on 20 December 2026, during the build of products home and the product list (spec #365, tickets #372 and #374).

The restyle has two standing rules that met in this build. A screen is built as its Figma frame draws it, and the front end computes nothing the backend should own (ADR 0028). Twice a frame drew something the spec's read did not carry: the quiz card's desktop step frame (`1095:15048`) draws colour swatches beside some answers, and the desktop Products Home frame (`1094:5897`) tints the second tag on each VIVIMOON TV card. The spec listed a quiz option as id, label and filters, and a TV item's tags as plain text. #374 added an optional `swatches` field so the card could draw them; #372 built the tags grey and asked.

We considered:
- Keeping every read exactly as its spec lists it. The frame then cannot be built, and each case becomes a question to the owner in the middle of a build.
- Letting the front end work the value out, for example a colour from a tag's label. That is a rule in the front end, against ADR 0028, and it breaks when the backend sends a label the front end does not know.

We chose:
- **A read may gain a small optional field that exists only so a frame can be drawn**: a colour, a swatch, a picture. The backend supplies the value; the front end draws it and derives none.
- **The field is optional.** When it is absent the component draws its plain form (a grey tag, an answer with no swatch), and the schema still accepts the item.
- **The field is validated at the boundary** like any other (a colour is a `#rrggbb` string) and is written into `docs/backend-expectations.md` in the ticket that adds it.
- **This covers display only.** A field that changes what a shopper can do, what something costs, or which items are shown is a read-shape decision for the owner, as before.

Consequences:
- An implementer who meets a frame that needs such a field adds it under this ADR and names it in the ticket's decisions; it is not an owner question.
- The quiz option `swatches` (#374) stay. The VIVIMOON TV tag colour is added by #380.
- The mock carries the drawn values, so stories match the frames.
- Open point, not decided here: the list of coloured lens colours is written twice, once in the front end's reading themes and once in the mock's filter groups (found in #375). Whether that list should come from the read is left to the polish pass.
