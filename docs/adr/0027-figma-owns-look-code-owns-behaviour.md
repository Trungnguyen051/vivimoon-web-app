# Figma owns the look, the code owns behaviour

**Status:** accepted. Settled during the finalized-UI grill.

The designer's finalized UI (Figma file "Vivimoon Website": the UI kit plus the Finalize UI Desktop and Mobile pages) replaces the site's look. Its screens also carry notes and states that sometimes differ from what the app does: a dropped field, a changed flow, a new rule. Some of those differences contradict rules we settled on purpose in earlier ADRs (Purchase Unit, Default Rx, Voucher selection, guest orders).

We considered:
- Making Figma the source of truth for everything, behaviour included. It's simple to apply, but a mockup can drop a settled rule by accident, and nobody would notice until it shipped.
- Rebuilding the components from the kit. It's cleaner on paper, but it throws away tested logic for a change that is only visual.

We chose to restyle the existing code in place. **Figma decides the look**: tokens, type, spacing, icons and layout, built exactly as drawn. **The code and the ADRs decide behaviour.** Each screen ticket lists every difference in behaviour between Figma and the app, and the user decides each one on its own.

## Consequences

- Visual problems in the design, such as low-contrast grey text or the 9px body size, are built as drawn and sent back to the designer to fix in Figma. The code doesn't quietly correct them.
- A Figma note that contradicts an ADR changes nothing until a ticket decides it. If it is adopted, the ADR is superseded explicitly.
- Screens with no final design (favorites, order review, guides) pick up the new tokens and components but keep their current layout.
- **Corners** (#444, amended 23 December 2026): the frames draw 2, 4, 8, 12, 16, 24 and 32px, which is Tailwind's own radius scale, so the app sets no `--radius` of its own. A drawn corner that is a step is written by its name (`rounded-2xl`); the drawn ones that are not (20, 28, 40, 140, 220) are written as `rounded-[20px]`. `tests/corner-radius.test.ts` holds both. Before, shadcn's `--radius: 0.625rem` gave 10, 14, 18 and 22px, and components wrote the right size by hand.
- **Neutral/05** is `#E5E5E5`, the variable's value and what the frames use, not the `#E6E6E6` written under its swatch (#444).
