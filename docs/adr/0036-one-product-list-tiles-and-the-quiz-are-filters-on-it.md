# One product list; tiles and the quiz are filters on it

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #314). Amended below: only the X hides the quiz card on the list, and the list is always three rows on desktop.

The app had many ways into lenses. Each Occasion was a Collection with its own page and advice header; coloured lenses and daily lenses had Collections of their own; the Quiz was a page of scored questions whose answers produced Quiz Matches, a best pick with reasons, and a Listing sorted by match. The Listing paged with "Xem thêm" and counted its pages in `?show=`.

The Finalize UI draws one list, "Tất cả mẫu lens", under the crumb "Sản phẩm". Its notes say every tile on Products Home opens that list with a filter already chosen ("chọn Lens cô dâu → màn sản phẩm sẽ auto select filter Cô dâu"). The quiz is a card with three questions answered in place, and its text says the list filters itself. Pages are numbered.

We considered:
- Moving the list under Products Home, at `/products/all`. It matches the crumb, but changes every link to the list and leaves the Collections the backend creates (sale, new arrivals) without an address.
- Keeping the Occasion, colour and duration Collections as pages beside the filters. Two addresses would then show the same lenses, and the advice header is not drawn.
- Keeping the scored Quiz page behind the card. Nothing in the design opens it, and a recommendation is a rule the storefront would own (ADR-0028).

We chose:
- **The product list stays at `/collection/all-lenses`.** A Collection is whatever the API returns; each one uses the same page with its own banner and crumb.
- **Every tile opens the list with one filter on.** Occasion, makeup look, colour and duration tiles, and the menu's values, link to `/collection/all-lenses?<filter>`. Which filter a tile applies arrives with the tile.
- **The six Occasion pages, `colored-lenses` and `daily-lenses` are deleted**, with the Occasion advice header. Their addresses return 404; the storefront is not live.
- **The Quiz is three questions on a card, and each answer is a filter.** The same card sits on Products Home, in the list's grid and on the Knowledge list. On the list the third answer filters in place and the card goes; elsewhere it opens the list with the filters on. The scored Quiz, Quiz Matches, the best pick, the "match" sort, saved answers and the `/quiz` page are deleted; `/quiz` returns 404.
- **The Listing's address changes.** `?page=N` replaces `?show=N`, with 8 lenses a page. `?price=` holds the drawn price ranges and replaces `minPrice` / `maxPrice`. `quiz=` is gone. `view=` keeps three values and "Cận mắt" is the unwritten default.
- **The power box sends the Default Rx and enforces nothing.** The box reads "Ưu tiên hiển thị lens có độ cận của bạn"; whether the list hides lenses without that power or ranks them lower is the backend's answer. The mock keeps hiding them.
- **Filters apply at once on desktop and on "Áp dụng" on mobile**, as each width is drawn. "Xoá lọc" clears the chips and leaves the power box.
- **Hiding the filters, closing the power box on mobile and closing the quiz card are not part of the address.** The last two last for the visit.

Consequences:
- A shopper who answers the quiz gets a filtered list, not a recommendation. If Vivimoon wants one again, it is a backend answer shown by the page, not a scoring rule in the storefront.
- An Occasion is now only a filter value. Its advice copy has no place to show.
- The Listing and Search both page by number and share one pagination control and one product card.
- A shared link written with `?show=` or `minPrice` opens the list unfiltered on page 1; the storefront is not live, so none are in circulation.
- Products Home and the list hold no tile, count, option list or sort rule of their own; `docs/backend-expectations.md` lists what they read.

## Amendment (spec #526, designer answer 21, owner, 23 Dec)

- "On the list the third answer filters in place and the card goes" no longer holds. The third answer still filters in place; the card stays, back at its first question. Only its X hides it: not two filter groups, not a total under six, not an answer given here or on another page.
- "The last two last for the visit" now holds for the mobile power box alone. A closed quiz card stays away until the next sign-in, and for a guest until the browser is closed. Closing it is still not part of the address.
- The mark is one cookie, which the browser writes and the server reads before it draws the list (`lib/products/listing-marks.ts`), so a closed card is absent from the first HTML. A guest's ends with the browser; a member's lasts as long as a sign-in does (30 days). Every successful sign-in deletes it, in `startSession`; signing out leaves it. The backend keeps nothing.
- Known limit, accepted: Safari keeps a cookie written by a page's script for 7 days at most, so there a member's closed card can come back after 7 days.

## Amendment (spec #526, designer answer 22, owner, 23 Dec)

- "with 8 lenses a page" no longer holds on desktop (1024 and wider). The list always fills three rows, of 3 columns beside the filters and 4 with them hidden, and the quiz card takes one tile: 8, 9, 11 or 12 lenses. A phone keeps 8. The Listing read takes the size (8 to 12; none means 8) and names it in its answer, which the page numbers are counted by; the backend still decides the page.
- "The last two last for the visit" no longer holds for the filters either (the line's first item, page state until now): hiding them lasts until the browser is closed. It is still not part of the address. A lens group's name in the desktop menu, which leads to a section of the column (ADR 0034), shows them again.
- Three facts only the browser knows decide the size: the card is closed, the filters are hidden, the screen is desktop-wide. Each is a cookie the browser writes, beside the closed mark above; the server reads them before it draws, so the first HTML is right and nothing is fetched after load. Without cookies the size is 8 at both widths. The width's cookie lasts a year, so it outlasts the other two.
- A change (the X, the filter button, the width crossing 1024) writes its cookie and asks the server for the page again; the list on screen stays until the answer, then columns, card and lenses change together; when the width crosses 1024 the columns, which are CSS, turn at once and the lenses follow. When the size changes the shopper is moved, without a history entry, to the page that holds the first lens they were on. Without a connection, or with cookies blocked, the press changes only what is drawn and the lenses stay.
- Rejected: the size in the address (`?size=11`). Every link to the list is drawn without knowing it, so a returning shopper would see 8 lenses and then a correction on every entry.
- Known limits: the same `?page=3` holds other lenses at another size, and older history entries keep their page number; the first list after the screen changed between phone and desktop width, with the card closed or the filters hidden, is drawn for the old width and then asked for again.
