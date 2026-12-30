# The product page shows what Figma draws, and one buy box serves four places

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #315). Applies ADR-0027's successor rule (literal Figma accuracy) and ADR-0028 to quick-add and the product page.

The Finalize UI redraws quick-add and the product page on both widths. It draws the same purchase block four times: the desktop quick-add dialog, the mobile quick-add sheet, the product page, and the mobile product page's "Chọn độ cận" sheet. It does not draw several things the app has: a compare button, the review list with "write a review" and helpful votes, the Bundle block, the colour selector, the stock count, star ratings, badges, promo chips, the comfort block, the spec table. It draws one thing the app lacks: "Sản phẩm bạn đã xem".

We considered:
- Leaving undrawn features in the code, unreachable. Dead code is paid for at every refactor; git keeps it.
- A second buy box for quick-add or for the mobile sheet. Four drawings of one block would drift.
- Asking the backend for recently viewed products per account. It needs a new endpoint and does nothing for a guest.

We chose:
- **One buy box.** `AddToCart` is the purchase block in all four places. The product page and its mobile sheet share one state, so a power picked in one shows in the other (amended: the sheet is gone, three places).
- **The buy box is as drawn.** "Mua theo đôi" / "Mua theo chiếc" with the pair first; power as a grid of chips, left and right for a pair, one grid for a single; the "Lưu ý khi chọn độ cận" hint in place of the power-guide link; quantity. No colour selector, no "Hạn sử dụng" row, no stock line: the page uses the product's first variant. The price always reads per lens ("/ chiếc"), as drawn; what the shopper pays still comes from pricing (ADR-0003, ADR-0023).
- **Which powers can be bought is the backend's.** A power the product does not carry right now is a disabled chip. The Default Rx pre-fills the chips; when that power is not offered, the first available one is chosen (amended: nothing is chosen).
- **Buttons follow each frame.** Desktop quick-add: "Xem chi tiết" and "Thêm vào giỏ" (amended: "Mua ngay" and "Thêm vào giỏ"). Mobile quick-add: "Mua ngay" and "Thêm vào giỏ", with a "Chi tiết" link. Product page: "Mua ngay" and "Thêm vào giỏ", in the buy box on desktop and in a sticky bar on mobile. While the power grid is on screen the bar acts on it; once it is scrolled past, the bar opens the "Chọn độ cận" sheet (amended: there is no sheet, the bar always acts on the page).
- **After "Thêm vào giỏ"** the dialog or sheet closes, the picture flies to the header cart and the badge goes up. No mini cart opens. A toast is shown only on the mobile product page, where it is drawn (amended: after every "Thêm vào giỏ"). "Mua ngay" goes straight to checkout, as before.
- **The product page's sections are the drawn ones, in the drawn order per width:** description (four figures, a seven-row table, three texts: a panel on desktop, accordions on mobile), the returns banner, "Lens này có êm không?", "Tông make up gợi ý", "Đánh giá từ người mua" (buyer photos only), "Video cận chất", "Có thể bạn cũng thích", "Sản phẩm bạn đã xem". A section with no data is hidden.
- **Retired, code and routes deleted:** product comparison (toggle, Comparison Tray, Comparison Matrix, `/api/products/compare`), Helpful Votes (`/api/reviews/[id]/helpful`), the product-page review list and its write button, the Bundle block and its buy-box store. Writing Reviews is retired too (spec #425).
- **Recently Viewed lives on the device**: a persisted list of product ids, the same for a guest and a member, read back through the catalogue.

Consequences:
- The Comparison Tray, Comparison Matrix and Helpful Vote leave the glossary. ADR-0027's "product comparison keeps its current layout" no longer applies: there is no comparison.
- A Bundle can no longer be added from the storefront. The pricing rule for a Bundle is the backend's to keep or drop (ADR-0028).
- A product with more than one variant shows only its first. The mock gives each lens one colour.
- A saved Default Rx may be a power that is not a drawn chip (any 0.25 step to 10.00); the buy box then starts on the first available power, not on the shopper's own (amended: that eye starts with nothing chosen).
- Ratings and review text are no longer shown anywhere on the product page; Reviews are no longer written on Vivimoon either (spec #425, ADR-0026 superseded in part).
- The storefront is not live, so the deleted routes owe no redirect.
- Amended 23 Dec 2026 (spec #526, #536, designer answer 16): desktop quick-add's buttons are "Mua ngay" and "Thêm vào giỏ", for a pair and for a single lens (`1095:20341`, `1095:23239`); "Xem chi tiết" is now a "Chi tiết" link on the name's row. "Mua ngay" does there what it does everywhere: straight to checkout, not into the cart, the dialog closes, nothing flies and no toast shows.
- Amended 23 Dec 2026 (spec #526, #536, designer answer 17): every "Thêm vào giỏ" of the buy box, in all four places, ends with the success toast that names the added lens, once its picture has landed and the badge shows the line. The buy box sends it; its hosts send none.
- Amended 29 Dec 2026 (designer answer 18): no power is chosen by default, whatever the frames draw. The Default Rx still pre-fills an eye when its power is on offer and is not 0 (0 means none is saved for that eye); any other eye starts empty. "Mua ngay" or "Thêm vào giỏ" with a power missing adds nothing: it scrolls the power chips into view and shows a black-edged toast that asks for the power. The mobile product page's "Chọn độ cận" sheet (`1129:4497`) is gone, so the buy box serves three places, and the sticky bar acts on the page's own buy box wherever the page is scrolled.
