# One product list; tiles and the quiz are filters on it

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #314).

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
- The Listing and Search both page by number and share one pagination control and one product card. ADR-0031's "numbered pages where the Listing has show more" no longer describes a difference.
- A shared link written with `?show=` or `minPrice` opens the list unfiltered on page 1; the storefront is not live, so none are in circulation.
- Products Home and the list hold no tile, count, option list or sort rule of their own; `docs/backend-expectations.md` lists what they read.
