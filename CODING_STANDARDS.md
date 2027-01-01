# Coding standards

The rules `mattpocock-skills:code-review` holds a diff to. Each rule is one line; the ADR it cites carries the reason, and a rule citing PR numbers was raised by review in each of them. `/mattpocock-skills:retro` adds a rule here when a review catches a judgement call twice. Anything lint, `tsc` or a test already enforces stays out.

## Data and seams

- A resource lives at `lib/api/resources/<name>/{index,mock,upstream}.ts`, selected by `API_MODE_<RESOURCE>`; that network seam is the only mock/real swap point. (ADR-0001)
- A Server Component imports a resource directly for read-only catalog data, and fetches its own `/api/*` for any state a route handler mutates. (ADR-0002)
- A resource references another resource's IDs only when `DEPENDS_ON` declares it; compose across resources in the page. (ADR-0018)
- A route handler parses the request, reads the session, makes one resource call and maps that resource's errors; work that follows the call lives behind the seam, in the mock adapter. (ADR-0028)

## Money and cart

- Every price shown comes from `POST /api/cart/price`; the client multiplies nothing a shopper sees. (ADR-0003)
- Every cart line a caller asks about is rendered, from `lines` or from `unavailableLines`. (ADR-0012)
- Cart mutations gate on the store's `hydrated` flag. (ADR-0008)
- A field that feeds `lineKey()` ships in the schema before its UI does, so persisted carts keep their keys. (ADR-0004)
- A line key names a lens and its powers, not one adding of it: a key kept outside the cart (a saved order, an open page) may meet a line added later. Code that acts on a kept key says how it knows the line is the same one: a cart line's `addId` names the adding. (#562, #569, #651)

## Derived values

- A value derivable from another field is computed at the point of use by a pure function, and stays out of the schema. (ADR-0005, ADR-0011)

## UI

- Checkout UI branches on the `PaymentIntent` shape (`qrCode` or `redirectUrl`); a new method is an entry in `lib/payments/methods.ts`. (ADR-0007)
- A route sets its own width through `PageContainer`; the locale layout stays unconstrained. (ADR-0013, ADR-0015)
- Every `fill` image carries `sizes`. (ADR-0014)
- A picture our own code names is imported from `assets/`, so the browser keeps it for a year; `public/` holds only what the data names and what has a fixed address. (#583; `tests/image-pipeline.test.ts`)
- The box of a content picture (`FadeImage`) is grey until the picture is there; a cut-out on a clear ground has no box. (#589)
- Where shadcn has a component, the kit part is built on it and only the look changes, to match Figma; a part is built by hand only when shadcn has none. (spec #446, owner 22 Dec)
- A shadcn part comes from the public registry, style `base-nova`, read as a file and adapted by hand; the shadcn command is not run (it installs packages and overwrites files), and its import of the `cn` package is replaced with `@/lib/utils/cn`. (spec #446)
- `components/ui` primitives are Base UI, except where shadcn's own `base-nova` component uses another library (`input-otp`, Embla). (ADR-0016)
- A Figma difference in look is applied; a Figma difference in behaviour that contradicts an ADR is raised, and the code's rule stands until an ADR changes it. (ADR-0027)
- Design fidelity: every kept difference from Figma quotes its spec, ticket, ADR or designer-gap line. (#349, #350)
- An icon takes its size from a class and its 1.5px line from `app/globals.css`; one drawn with another line gets a `stroke-…` class in real px at every size, and that is its only reason for one. (#495)
- A shared component draws two ways (a flag or a variant) only where the two surfaces' frames differ, and that prop's JSDoc names both frames. (#425)

- Repeated items carry an explicit `id` from the data (the schema has the field) and key on it; an id made from the index is the index. Content fields repeat. The one exception is the paragraphs of one text (`localizedBodySchema`): plain strings in a fixed order, keyed by their index, because a paragraph may repeat. (#33, #34, #52, #59, #384, #521)
- A heading the frame draws on two or more lines breaks where the frame breaks it: compare the lines side by side, and add `text-wrap` when they differ (`app/globals.css` balances every `h1` to `h3`; no test sees the break). (#499, #521)
- Fixed or sticky UI reserves its own space: the page keeps bottom room equal to the bar's height plus the safe area, from one shared variable. (#384)
- A CSS duration token read from JS may be in seconds (`.6s`); parse the unit. (#384)
- Every client request renders a visible failure state: each `if (result.ok)` has its else. (#18, #147, #149, #188)
- An empty section is omitted whole, heading and controls included. (#60, #141, #142, #146, #150)
- A live region is mounted before its text arrives; a confirmation uses `role="status"`. (#143, #147, #149)
- A decorative image inside an already-named link or heading has `alt=""`. (#33, #52, #141)
- A link's `onClick` that changes this tab (a refresh, a mark, an animation) runs for `isPlainClick` (`lib/utils/plain-click.ts`) only: a modified click opens another tab and leaves this one as it is. (#547)
- A submit handler guards against a double submit with a synchronous `useRef(false)`, as sign-up and add-to-cart do. (#18, #143)
- An action that ends an order's life (cancel, expire) gets a read-side guard in every page that shows the order (redirect or an ended state), with a test, in the same ticket: on Back, on a reload, and when an action on an open page is refused because the order has moved on. A cancelled order must not show a live QR. (#417)
- State copied from a server read, storage or the address names what makes it read again: another member, sign-out, another tab, an answer that comes later. `scripts/interrupted-pages.mjs` interrupts a shopper in such places. (#638)
- An action's logic is its own function, apart from the click handler, so a confirm step is a wrapper and not a rewrite. (#417)
- When a component replaces another, each behaviour the old one's tests and comments held is carried over with its test, or the PR says it is gone. The Knowledge carousel lost its rise into view and the pause of a hidden video this way. (#629)
- Reuse a sibling component by widening its prop type (a `Pick<>` of what it reads), never by copying it. (#417)
- Prevent a browser default at its source; do not undo it afterwards. Stop the native `#fragment` jump with `scroll-margin` on the target and scroll only the container, never `scrollTo(0, 0)` after the jump. (#436)
- Prefer a framework's documented opt-out to overriding one of its internal methods (replacing the `scrollIntoView` Next calls breaks across versions). When there is no opt-out, say so in the PR. (#436)
- A string or constant a Server Component uses lives in a module without `'use client'`; a server file passes a client module's export through unchanged, never computes with it. (#374)

## Stories

Storybook's "Best practices for using Storybook with AI" (docs/ai/best-practices, v11): agents read stories and component docs as the examples to reuse.

- A story shows one concept or use case. Several renders in one story are fine when they show the same concept; a story that mixes sizes, variants and states is split.
- A component has a JSDoc comment above its export saying what it is for and what to use instead when it is the wrong choice, with a one-line `@summary`.
- A story has a JSDoc comment saying when and why to use what it shows, not a repeat of its name, with a one-line `@summary`.
- A prop whose purpose its name and type do not make obvious has a JSDoc description.
- A story agents should not copy (an anti-pattern, a deprecated use, a test-only fixture) carries `tags: ['!manifest']`.
- An MDX docs page states its values in the file itself; values rendered from an import are invisible to agents.
- A story drawn for one width sets its viewport in the story: `globals.viewport`, using the shared desktop and mobile viewports in `.storybook/preview`. (#336)
- A page or whole-route story uses `layout: 'fullscreen'` and the route's own padding; it renders at the width the route does. (#384)
- A page story taller than 4,000px has a full-size story for each of its sections: its own baseline is saved scaled down to 4,000px, where a small change can pass. (#466)
- A play function that scrolls inside a dialog or sheet first waits for focus to land inside it. (#379)
- New steps in an existing play function go before its last ones: the picture shows where the focus ends, ring included. (#457)
- Every story passes its accessibility check (`@storybook/addon-a11y`, run by `npx storybook tools test run` and CI's `pictures` job); the fix goes in the component. No rule is turned off in `.storybook/` (the one scan exclusion is Base UI's own `data-base-ui-focus-guard` spans). A contrast drawn by Figma itself switches off that one rule on its story, `parameters: { a11y: { config: { rules: [{ id: 'color-contrast', enabled: false }] } } }`, with a one-line reason naming its entry in `docs/reports/a11y-design-violations.md`, where the owner rules on it; the line goes when the entry is settled. Never `test: 'todo'`, which hides every rule; `tests/story-a11y-marks.test.ts` enforces it. (#398, #530)
- A baseline picture is drawn by CI and put in place with `scripts/accept-pictures.sh`; none is drawn or updated on another machine (`docs/agents/checks.md`).
- Every story file sets an explicit `title: '<Group>/<ComponentName>'` in its meta, in an existing group (UI, Kit, Commerce, Layout, Shell, Foundations) or a feature group (About, Account, Auth, Cart, Checkout, Knowledge, Lookups, Products, Search, Support); `tests/story-titles.test.ts` enforces it.

## Testing

- A new test or guard is shown to go red against the bug it names, and the commit says so. (#58, #61, #65, #103, #127, #143, #147, #162)
- A test walks the source list (schema options, data table, `locales`) and derives its expectation from it. (#45, #50, #59, #60, #140, #147)
- A link, tile or chip is tested by following it through the real page path to its destination. (#50, #58, #127, #146, #148)
- A name that comes through `aria-labelledby` from a control is read from Chromium's own accessibility tree (Playwright, CDP `Accessibility.getPartialAXTree`): Chromium names a list after its combobox's picked value, while jsdom and a play function's `toHaveAccessibleName` share one library that answers the combobox's label. (#530)
- Locale-dependent output is asserted in every locale. (#52, #68, #146, #150)
- A test's expectation covers every item its acceptance criterion names, the ones the code misses included. Work left to another ticket is named in that ticket's text. (#332, #338)
- A test deleted with a removed feature takes only that feature's checks with it: an assertion about something that stays (a pinned button, a picture's size) moves to a test that stays. (#646)
- A test that asserts a text is absent looks for a whole key or a planted value, long enough that a random id cannot hold it. (#564)
- A test that something is left alone (a cart not emptied, an event not sent) gets its data from the code that writes it in the app, and goes red when the guard it names is removed. A change to a stored shape checks every such test that writes that shape by hand. (#651)

## TypeScript and schemas

- Option lists, limits and counts derive from the schema or one named constant. (#23, #116, #141, #146, #147, #237)
- A schema field is constrained to the values that render correctly: `.min`/`.max`, required, invariants in both directions. (#23, #27, #148, #149, #237)
- `searchParams` are read through `lib/utils/search-params.ts`; a malformed value counts as absent. (#62, #141, #145, #216)
- A per-enum mapping is exhaustive: `Record<Enum, …>` or a `switch` with a `never` default. (#54, #127, #147)
- The source is typed (`as const`, keyed map) so the call site needs neither a cast nor `!`. (#23, #96, #147)
- An unauthenticated read returns an explicit `Public*` shape, as `PublicOrder` does. (#184, #233, #237)
- A lookup for optional decoration returns `undefined` and the page renders without it. (#150, #162)

## Copy and i18n

- Dates and money are formatted through `lib/utils/format.ts`. (#59, #162, #188, #214)
- A number stays out of the sentence: the dictionary holds `{count}`, code supplies the value. (#45, #68, #141, #150)
- A fact (threshold, return period, contact detail) is stated once, and both locales say the same thing. (#147, #211, #214)
- Data stores an id; its name comes from the dictionary. (#60, #184, #188)
- An error is shown by branching on its code to dictionary copy. (#143, #147)
- A message placeholder is filled with `fill()` from `lib/i18n/fill.ts`, never an inline `.replace('{…}', …)`; every value names a placeholder the string has, and the other way round. (#300)
- A counted string has `{ one, other }` forms, selected with `Intl.PluralRules`. (#150, #188)

## Vocabulary

- Names in code, tests and copy use the `GLOSSARY.md` term. Wire names that mirror the upstream API keep the upstream spelling. (ADR-0017)
- A comment that says what other code does is true of that code today: the reviewer opens it. (#658)
