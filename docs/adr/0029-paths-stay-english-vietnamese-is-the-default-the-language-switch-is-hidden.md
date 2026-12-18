# Paths stay English, Vietnamese is the default locale, and the language switch is hidden

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #306).

The designer's rule notes in the Finalize UI write Vietnamese paths (`/tai-khoan/...`, `/tim-kiem?q=&tab=`) and the frames show no language switch. The app has 28 pages with English path segments under `[locale]`, a hand-rolled locale proxy with no per-locale path map, `en` as the default locale, and a language switch in the header. The storefront is not live, so no customer or search engine holds a link yet.

We considered:
- Renaming every segment to Vietnamese for both locales. It touches every route, link and test for a small search gain; the slugs a search engine weighs most (Articles, FAQ Entries, Guides) are already Vietnamese.
- Localising paths per locale (`/vi/tai-khoan`, `/en/account`). It needs a path map and a translation layer in the proxy that do not exist.
- Deleting the English locale, since the design is Vietnamese only. It throws away working content that costs little to keep.

We chose:
- **Path segments stay English for both locales.** The designer's paths are illustration. A new page takes an English segment: the search results page is `/search`, not `/tim-kiem`.
- **`vi` is the default locale.** A visitor to the bare domain lands on `/vi`. (Amended by ADR-0033: the bare domain lands on `/vi/home`.) Both `/vi` and `/en` prefixes stay visible in the URL.
- **The language switch is hidden, and the English routes and content stay.** `/en/...` still works for anyone who types it. The dictionary stays complete in both locales, so new copy added by the restyle gets an English entry too.
- **No redirects.** Nothing is live, and no path changes.

Consequences:
- A Figma note that names a Vietnamese path is read as "the page for this", never as a route to create.
- Bringing the switch back is a header change only, as long as the English dictionary has been kept complete.
- If the site goes live and a path later changes, that change owes a redirect.
