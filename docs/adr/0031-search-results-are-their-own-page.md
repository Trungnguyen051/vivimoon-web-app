# Search results are their own page, not a Listing

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #319).

Search results were a Listing: `/collection/all-lenses?q=gray` showed the matching lenses with every filter, the sort and "show more", and the search panel offered Suggested Categories that opened the Listing narrowed by one filter value. Search found lenses only.

The Finalize UI draws something else: a results page with tabs Tất cả / Lens / Bài viết, lenses and Articles side by side, a sort on the Lens tab and no filters anywhere. Its panel offers keyword suggestions, lenses and Articles, and no Suggested Categories.

We considered:
- Keeping the Listing and adding an Articles block to it. It keeps filtering, but a Listing is a set of lenses whose whole state is its URL; Articles and tabs do not fit that, and the page would not match the design.
- Building the tabbed page and keeping `?q=` on the Listing as well. Two places to see search results, with different lenses in each once filters are applied.

We chose:
- **Search results live at `/search?q=...&tab=all|lens|blog`.** The path is English (ADR-0029); the parameters are the designer's. No `tab` means Tất cả. Tabs are links, so a reload, a shared link and a browser without JavaScript all open the same tab.
- **The results page is not a Listing.** Its lenses can be sorted and paged, not filtered.
- **The Listing no longer takes `?q=`.** `/collection/<any>?q=gray` redirects to `/search?q=gray&tab=lens`, dropping any filters on the old link.
- **Suggested Categories are removed.**
- **Search has its own resource key.** `search` (`API_MODE_SEARCH`) depends on `catalog` and `editorial`: a result is a lens or an Article, so Search goes to the real API only when both have. It is not part of `discovery`, so Products Home does not wait for Articles. (Added by spec #484.)
- **Mobile search opens full screen and adds one browser-history step**, so the back arrow, the phone's back swipe and the Android back button all close it.

What a Search matches, how each sort orders, and which keywords are suggested are the backend's (ADR-0028) and are listed in `docs/backend-expectations.md`, not here.

Consequences:
- A shopper can no longer narrow search results by colour, power or any other filter. If that is missed, the answer is filters on the Lens tab, not a return to `?q=` on the Listing.
- Search is the second page that pages lenses. Both number their pages and share one pagination control and one product card (ADR-0036); Search shows 24 to a page, the Listing 8 (amended: 8 to 12 on desktop, ADR-0036).
- The Support FAQ box (ADR-0020) is still a filter on one page and is not part of Search.
