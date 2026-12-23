# One site shell on every page except Home

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #312).

The Finalize UI draws the same announcement bar, header and footer on every page, cart and checkout included. Only Home, the splash (ADR-0033), draws no bar and no header; it still draws the footer. The app left the whole shell off the checkout flow and drew a slim checkout header there instead: logo, three steps, "Thanh toán bảo mật" and the hotline, with no footer. It did that through `SiteChrome`, a client component that checks the path.

The header's content changes too. The design draws five items (Về Vivimoon, Sản phẩm, Kiến thức, Hỗ trợ, Tra cứu), a product menu of four groups, a "Tra cứu" menu of two lookups, and no language switch (ADR-0029). The footer links to four destinations the design does not draw.

We considered:
- Keeping the slim header on checkout. It removes ways out of the purchase, but it is not what is drawn, and it leaves two headers to style, test and keep in step.
- Moving every page except Home into a route group with its own layout. It is the framework's idiom, but it moves every page file for no change a shopper can see.

We chose:
- **The full shell shows on every page except Home**: cart, checkout, the QR payment page and order success included. The slim checkout header is deleted.
- **Home leaves off the announcement bar and the header and keeps the footer.** One path check decides it: `SiteChrome`, changed from "not on checkout" to "not on Home". No route group.
- **The mobile menu is a full-screen panel under the top bar, not a side drawer.** The search field and the language switch leave it.
- **"Sản phẩm" is a link to Products Home that also opens the product menu on desktop. "Tra cứu" is not a link**; it only opens its two lookups, `/loyalty` and `/orders/track`. On mobile both rows only open and close.
- **The product menu's four groups are Màu sắc, Hạn sử dụng, Đường kính (GDIA) and Phụ kiện.** Chất liệu leaves the menu. A value opens the product list with that one filter on; on desktop a lens group's name opens the product list with no filter on, scrolled to that group's filter section (`#color`, `#replacement`, `#diameter`), and Phụ kiện's name opens the accessory page (amended by spec #436, ticket #439; on mobile a group row only opens and closes); "Xem tất cả" opens Products Home, on desktop and on mobile (amended by spec #436, ticket #438).
- **Four links with no drawn page open an empty titled page** at a fixed address, so the link does not change when the page is designed: `/stores`, `/support/policies/promotions`, `/support/policies/complaints`, and `/collection/accessories?category=<name>` for the three Phụ kiện rows. (Amended by spec #499, ticket #500: the two under `/support/policies/` are Policy pages now, at the same addresses.)
- **The cart icon opens the cart page.** No mini cart opens from the header. The icon and its count badge carry a stable handle on both widths, which the fly-to-cart animation aims at.

Consequences:
- A shopper in checkout can leave through the header or footer. Whatever shows the steps of the purchase lives in the page, not the header.
- On mobile "Xem tất cả" leads to Products Home, as on desktop (amended by spec #436, owner's answer to question 3 on #436: "yes, move it to Products Home too so the two menus agree"). It was the product list before, with no menu row leading to Products Home.
- Accessories need a category, and an accessory list page, before the three Phụ kiện rows show anything.
- The footer no longer links to order tracking and carries no tagline or copyright line. Order tracking is reached from "Tra cứu".
- The social icons and the "Đã thông báo Bộ Công Thương" badge are pictures until their addresses arrive.
- Which values each product menu group offers is the backend's (ADR-0028) and is listed in `docs/backend-expectations.md`.
