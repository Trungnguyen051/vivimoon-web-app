# The Support hub is the only FAQ, policies are pages, and Article text has blocks

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #320). Supersedes ADR-0020. Amends ADR-0019 where it says an Article's body is plain paragraphs, and ADR-0018 where it puts lenses beside an Article. Amended on 23 December 2026 by spec #499: the Article page is the same on both widths.

The Finalize UI draws Hỗ trợ as one page: six policy cards, a list of questions that open in place, and a contact block. It draws no search box, no Topic tiles, no order lookup form and no separate FAQ page. Each policy card opens a full page of a title, a picture and long text. The Knowledge article frames draw subheadings and pictures between paragraphs. The app had a hub with a search hero, a FAQ page with search and six Topics (ADR-0020), four one-paragraph policies that opened in place, and Articles whose body was `string[]`.

We considered:
- Keeping the FAQ page behind a "see all" link on the hub. It keeps search and deep links, but adds a link and a page the design does not draw, and the user asked for each screen to be built literally from its frame.
- Keeping policies as short paragraphs on the hub. The design draws six pages, and the returns text alone is longer than a row can hold.
- Keeping Article text as plain paragraphs and telling the designer subheadings cannot be built. Real articles need headings, and the content will come from a CMS that has them.

We chose:
- **The hub is the only FAQ.** It shows every FAQ Entry the API returns, in the order returned. The FAQ page, its search and its Topic browsing are retired; the old address forwards to the hub. Links that pointed at one answer (checkout, order history, footer) open the returns or shipping policy page.
- **A Policy is a page.** Eight of them live at `/support/policies/<name>`: `returns-warranty`, `shipping`, `payment`, `privacy`, `membership`, `terms`, and, linked from the footer only, `promotions` and `complaints` (added by the owner on 23 December 2026, spec #499). A Policy is a title, an optional picture and a body. Its text arrives by API; the mock holds the design's text as written. The storefront states no return or warranty window anywhere else.
- **Article and Policy bodies are a list of blocks**: paragraph, subheading, picture. There is still no markup in a body, so the reason ADR-0019 gave for plain paragraphs (content cannot inject markup) still holds.
- **The Article page is the same on both widths** (amended by spec #499, after the designer synced the frames on 21 December 2026). It has no lenses inside the Article, no closing banner (ADR-0018) and no share control, and shows related Articles under the text: as cards on desktop, as rows on mobile. A Reading Theme only files Articles and leads to no lenses.
- **On the Knowledge list each width follows its own frame.** The list has search, Reading Theme chips, sort and the newsletter form on mobile only, numbered pages of 12 on desktop and a "show more" button adding 6 on mobile.

## Consequences

- A reader can no longer search help content from Hỗ trợ. Storefront search (ADR-0031) covers lenses and Articles, not FAQ Entries.
- A Topic no longer appears on screen for FAQ Entries. It still files Guides.
- Seven of the eight policy pages have no text or picture in the design yet. They ship as titled pages and fill in when the content arrives.
- The drawn returns text promises a 60-day exchange where the app's copy said 15 days and a 30-day warranty. The app's other mentions are brought in line or removed, so the site makes one promise, and that promise is content the backend owns.
- Which Article is featured, the order of Articles and FAQ Entries, and which Articles are related are the backend's (`docs/backend-expectations.md`).
- The scored Quiz page is retired by the products area, which owns the quiz card the Knowledge list reuses.
