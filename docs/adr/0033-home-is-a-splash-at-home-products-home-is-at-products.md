# Home is a header-less splash at `/home`, and Products Home is at `/products`

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #308). Amends one sentence of ADR-0029.

The Finalize UI draws two pages where the app has one. Its "Home" is two picture panels and the footer: "Câu chuyện thương hiệu" and "Sản phẩm", each with one "Khám phá ngay" button, and no announcement bar, header, menu, search, account or cart. Its "Sản phẩm" is the page the app calls home today: hero, occasions, makeup looks, quiz, colour and duration tiles, VIVIMOON TV. The app serves that page at `/vi`, and the logo and eight other links point there. The Figma prototype has no click links, so the design says nothing about addresses or where the logo goes.

We considered:
- Showing the splash only on a first visit, or as a cover over the current home. Both need a remembered flag, and the root would show different things to different people, search engines and shared links.
- Not building the splash. The owner reviewed it and asked only for a more prominent button.
- Keeping the "Sản phẩm" page at `/vi` and adding the splash beside it. `/vi` would then be a products page with no name of its own.
- An unprefixed `/home`. It breaks ADR-0029's rule that both locale prefixes stay visible, and leaves no English splash.

We chose:
- **Home is the splash, at `/vi/home` and `/en/home`, shown on every visit.** The bare domain and `/vi` redirect to it. `vivimoon.vn/home` works as a short link, because the proxy already adds the default locale to any unprefixed path.
- **Products Home is at `/vi/products`.** It is the current home page restyled in place, not a new page.
- **Home has no site chrome.** Nothing the frame does not draw appears on it: no header, announcement bar, mini cart or comparison tray.
- **The logo goes to Home on every page**, checkout included. No menu item leads to Home, so the logo is the only way back.
- **On Home only the two buttons are links.** "Câu chuyện thương hiệu" opens the About page and "Sản phẩm" opens Products Home. A panel's picture is not a link; on a pointer device it zooms inside its panel on hover, and stays still under reduced motion. The hover is the user's addition; Figma draws none.
- **Links that meant "home" are sorted by what the shopper wants:**
  - The 404 and error page buttons go to Home.
  - Sign-out follows the designer's note: from an account page or checkout it goes to Home, from any other page the shopper stays where they are.
  - "Tiếp tục mua sắm" on order success and "Mua sắm ngay" on the empty cart go to the product list (all lenses), as the designer's note says for the same button on the empty order history.
  - The product page breadcrumb has no home crumb. Its first crumb is "Sản phẩm" and opens Products Home.

Consequences:
- ADR-0029's "a visitor to the bare domain lands on `/vi`" now reads "lands on `/vi/home`". The rest of ADR-0029 stands: paths stay English and both prefixes stay visible.
- A shopper who types the bare domain or clicks the logo is one click from any product. Ads, search and social links should point at `/vi/products` or deeper.
- Home needs a layout without the site chrome that every other page under `[locale]` gets.
- "Trang chủ" in a designer note means Home, the splash.
- The storefront is not live, so the move from `/vi` to `/vi/products` owes no redirect beyond `/vi` → `/vi/home`.
