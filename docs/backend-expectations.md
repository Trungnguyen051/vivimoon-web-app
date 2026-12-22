# What the frontend expects of the backend

For the backend developer. Vivimoon's backend owns commerce rules; until it exists, the mock adapters under `lib/api/resources/` stand in for it (ADR-0028). Each line below is a behaviour the storefront relies on, with the ADR, `GLOSSARY.md` term or test that defines it. The shapes the frontend reads are the schemas in `lib/api/schemas/`; a real adapter translates the backend's shapes into them.

A route handler makes one resource call, so each behaviour here happens inside the backend call named, not in a second request from the storefront.

## Pricing a cart

- The backend prices every line from its own catalogue and ignores any price the client posts. (ADR-0003; `lib/api/resources/pricing/mock.test.ts`, "ignores a posted unitPrice")
- A line that cannot be priced is reported in `unavailableLines`, never dropped: every requested line comes back in exactly one of `lines` or `unavailableLines`. (ADR-0012; `pricing/mock.test.ts`, "every requested line comes back in exactly one of lines/unavailableLines")
- A lens is priced per single lens and each line carries a Purchase Unit: a pair costs two. An accessory has no Purchase Unit and no Rx. (ADR-0023; GLOSSARY "Purchase Unit", "Product Kind")
- At most one Voucher applies per order. With no code sent, the best currently valid one is pre-selected; a picked or typed code replaces it. (GLOSSARY "Voucher"; `pricing/mock.test.ts`, "auto-applies the best applicable voucher and does not stack")
- The response lists every currently valid Voucher, member-only ones only for a signed-in member; an expired or used one never applies. (GLOSSARY "Voucher"; `pricing/mock.test.ts`, "lists every currently valid Voucher for the radio list")
- A Bundle's saving applies only when the whole Bundle was added together, once per complete set. The storefront no longer offers a Bundle, so backend decides whether the rule stays. (ADR-0037; GLOSSARY "Bundle"; `pricing/mock.test.ts`, "Bundles")
- Spend Tiers are counted from the subtotal after the Bundle saving, and the response reports the amount still missing for free shipping (`freeShipping`) and the amount off from a `discount` tier inside `productDiscount`; it no longer lists the tiers or the next one. A Gift is its own 0₫ line, never a Cart Line. (GLOSSARY "Spend Tier", "Gift"; `pricing/mock.test.ts`, "Spend Tiers and Gifts")
- With no shipping option chosen, the cheapest quoted option for the address is charged, and the response names it. (`pricing/mock.test.ts`, "auto-selecting the cheapest shipping option")

## Placing an order

- Placement re-prices the cart itself and refuses the whole order when any line is unavailable; it never places a partial order. (ADR-0012; `lib/api/resources/orders/mock.test.ts`, "mockOrders.place")
- There are no points (ADR-0044). Placing an order counts nothing toward a tier: its total counts once, when the order becomes delivered, toward the Loyalty Phone it was placed with. (ADR-0044; GLOSSARY "Loyalty"; `orders/mock.test.ts`, "spend toward the tier")
- A member's tier is the tier of their account's phone, so a guest's delivered orders count for them once they sign up with that phone. An order with no Loyalty Phone counts toward its recipient's phone. (ADR-0044; `app/api/auth/auth-routes.test.ts`, "gives a new account the tier of its phone's delivered orders")
- Placing an order saves the method it was paid with as the member's preferred payment method. (`orders/mock.test.ts`, "saves the method a member paid with"; `app/api/orders/orders-preferred-payment.test.ts`)
- A failure in saving the payment method leaves the order placed and the response a success. (ADR-0028; `orders/mock.test.ts`, "still places the order when a follow-on step fails")
- The Order Code is random and unguessable: it is the only credential Order Lookup asks for to show an order in full. (ADR-0022; GLOSSARY "Order Code")
- A QR or e-wallet order carries a payment intent with either a `qrCode` or a `redirectUrl`; a COD order carries none. (ADR-0007, ADR-0025; `lib/api/resources/payments/mock.test.ts`)
- A QR order still unpaid when its hold runs out is expired, and can be renewed or cancelled. There is no switch to COD from the QR page. (`lib/api/resources/orders/mock-payment.test.ts`)

## Looking an order up

- Order Lookup is public and its one field takes an Order Code or a Carrier Tracking Code. The storefront sends what was typed and never says which it is; backend decides what it matches. The mock tries the Order Code first, then the carrier's, both read leniently (surrounding spaces, a leading `#`, case); a code that matches neither is "not found". (ADR-0022; GLOSSARY "Order Lookup"; `app/api/orders/track/track-routes.test.ts`)
- Who sees what. By the Order Code, a secret: anyone sees the whole public order. By the Carrier Tracking Code, which is printed on the parcel: the signed-in member who owns the Order sees the same; a visitor, another member, and anyone at all for a guest Order nobody has joined get a masked read. (ADR-0022)
- The masked read has the same shape. Masked, as strings the page draws as sent: the recipient's name, the phone, the Order Code. Left out: `address.line1`, `address.ward`, `note`, every line's `rx`, and the Vouchers behind the discount (`totals.appliedVouchers` is empty: a used Voucher's `usedOn` carries the Order Code). Shown: products, quantities, the amounts, status, `paid`, dates, shipping method, sales channel, the province, the Carrier Tracking Code. A line's `lineKey` must not spell out the powers, as the storefront's own keys do; the mock sends `line-1`, `line-2`. `address.province` must be a province's own name from the locations list, never free text. The internal `id` is sent and must open nothing for anyone but the owner. The mock's masks are "N*** T*** M***", "**** *** 678" and "VVM-********"; backend may choose others. This is the working default for designer question 26: another answer changes this data, not the page.
- The masked Order Code finds nothing, and only the Order Code opens the QR page's read and actions: a Carrier Tracking Code there is "not found".
- Backend must limit how often Order Lookup can be tried. Carriers' codes can be guessed, Order Codes cannot, so the limit guards privacy and not only load. The mock has none. (ADR-0022, amended)
- An order read by its internal id belongs to one account; anyone else's id answers as a missing one. (`app/api/orders/[id]/route.ts`)
- Order Lookup's answer may carry `paid`: whether the order is paid. It is optional and display-only (ADR 0041): on a phone the tracking result draws "Đã thanh toán" as a step and ticks it only when `paid` is true; absent or false it stays empty while the later steps go on. The page takes the other steps from the Order's status and never works out whether it is paid. Backend decides when an Order counts as paid, a cash-on-delivery one included. The mock sends whether the payment's status is `paid`. (`app/api/orders/track/track-routes.test.ts`)
- Order Lookup's answer always carries `ownedByViewer`: whether the signed-in member owns the Order, worked out by backend from the session. The tracking result draws its one button, to the Order's full page, only when it is true, and compares no ids. A visitor, another member and a guest Order nobody has joined get false. The lookup itself needs no session. (ADR-0039; `app/api/orders/track/track-routes.test.ts`)

## Verifying a phone

- An account exists only once its sign-up phone is verified, and the phone cannot change afterwards. (ADR-0021)
- Verifying a phone joins every guest order placed with it to the account, once and for good, however the number was typed. (ADR-0026; `app/api/auth/auth-routes.test.ts`, "verifying a phone joins every guest order placed with it")
- A failure in joining orders leaves the sign-in a success; what is left is picked up at the next verification. (ADR-0028; `auth/mock.test.ts`, "still signs in when joining fails")
- A `reset` challenge returns a one-time reset token and signs no one in. (`auth/mock.test.ts`, "leaves a reset challenge alone")
- Setting the new password with that token signs the shopper in and answers with the account. (ADR-0035)
- Sessions are signed and expire. (ADR-0009; `lib/auth/cookie.test.ts`)

## Signing in and signing up

The pop-up shows what comes back and counts nothing itself. (ADR-0030, ADR-0035)

- A failed sign-in says how many tries are left and, once locked, until when. Backend decides the number of tries and the length of the lock; the design writes 5 tries and 15 minutes. The mock counts per phone.
- A code request names its channel, Zalo or SMS. A wrong code says how many tries are left; a send lock says until when. Backend decides both; the design writes 5 tries and 15 minutes.
- Sign-up's code is asked for again by sending the registration again (name, phone, password and the channel wanted), so the new code carries it; a bare code request for a sign-up creates no account. Forgot password asks again with a plain code request.
- Backend checks the password rule too (at least 8 characters, letters and digits), and refuses a new password equal to the old one.
- Sign-up answers "this phone already has an account", and forgot password may answer "no account with this phone". Backend decides whether forgot password reveals that; the mock does, so the drawn state can be reached.
- The account may carry a short name for greetings ("Minh Anh"); without it the full name is shown.
- Backend decides which vouchers a new account receives. The welcome step lists what the voucher wallet returns; the mock returns the two the design draws.
- Complete profile saves the birthday, the gender and the Default Rx through the account update. A Default Rx is any 0.25 step from 0.00 to -10.00, stocked or not (ADR-0037); the account update refuses anything else. Nothing on the account records whether welcome was seen: it is shown once, straight after sign-up.
- The storefront signs in by phone and password only. There is no Google or Apple sign-in, and no endpoint for either.

## Reviews

- The storefront writes no Reviews: there is no form, upload or delete, and an order's lines carry no Review state. (spec #425, ADR-0026 superseded in part)
- The storefront no longer sends Helpful Votes and no longer shows review text or ratings on the product page, so it reads neither a product's Reviews nor which lines a member may review of it. (ADR-0037)

## Search

The storefront sends the typed words, the tab, the sort value and the page, and shows what comes back in the order received. It holds no matching, ordering or suggestion rule of its own. (ADR-0031; GLOSSARY "Search")

- Backend decides what a Search matches. The mock matches a lens on the words shown on it (name, colour, Dòng lens, hạn sử dụng, makeup style, Occasion, có độ / không độ) and an Article on its title, ignoring accents and capitals; every typed word has to match. The designer's note says "title only", but the keywords the design itself draws ("Lens khoá ẩm", "Lens cận", "Lens 6 tháng") find no lens under that rule.
- Backend decides what each sort value orders by: `default`, best-selling, price up, price down, newest. The mock's default is best match first, then best-selling.
- The search response carries a total for lenses and a total for Articles, plus one page of the asked tab: 24 lenses or 12 Articles. The "all" tab asks for the first 8 lenses and 6 Articles.
- The suggest response, asked for from 2 typed characters, carries keyword suggestions, lenses and Articles, each with its total. The storefront shows the first 4 / 4 / 3 on desktop and 3 / 2 / 2 on mobile. Backend decides which keywords are suggested; the mock offers the typed words, matching lens names and matching popular keywords, and only ones that find a result.
- Backend supplies the popular keywords (the design's "admin cấu hình"). The mock returns the six the design draws.
- Backend decides which lenses are best-sellers, shown in the search panel and under "Có thể bạn sẽ thích" when a Search finds nothing.
- Backend logs Searches that find nothing. The storefront writes no log.
- Articles in results come from the same source as the Knowledge pages.

## Loyalty Lookup

The storefront sends a phone number, then the one-time code, and shows what comes back. It works out no tier, threshold or amount of its own. (GLOSSARY "Loyalty Lookup")

- The read is `POST /api/loyalty/lookup` with `{ phone, lookupToken? }`: a `POST`, so a phone never sits in an address or a server log. It answers for the session's own phone, or with a live token made for that phone; otherwise it refuses with `phone_unverified`, the same answer for every number, known or not. It is not `unauthorized`, which the storefront reads as an ended session. (`app/api/loyalty/lookup/route.test.ts`)
- The response (`loyaltyLookupSchema`) carries `phone`, `tier`, `tiers` (the four, lowest first, each with its minimum spend), `totalSpend` and `updatedAt`, and may carry `name`, `shortName` (what the greeting says), `memberSince` ("2025-03"), `next` (the next tier, the amount still to spend and what it gives, in the shopper's language; absent only on the top tier), `progress` (0 to 1, from the tier to the next) and `topTierBenefit`. An optional field left out is hidden; with no name the greeting is "Xin chào".
- Backend decides whose name a phone shows and from when. The mock takes the account with that phone, else the latest order's recipient, and the month its first delivered order was placed. A phone with no delivered order comes back with the phone alone, Thường and 0₫.
- The same resource carries the club content (`loyaltyClubSchema`), a server read that is the same for every visitor. It starts with the tier table, `tiers`: the four, lowest first, each with its `id` (the storefront names it), `minSpend`, `discountPercent` off every order and `birthdayOffer`, which is `general` (the store's own programme), `percent` with the share off, or `free`. The offer is for one pair of 6-month lenses.
- The club content also carries `moments` (at most four, each with an optional `image` and a `caption`), `testimonials` (`name`, `avatar`, `tier`, `quote` without quotation marks) and `faq` (`question`, `answer`), each in the order shown and each item with an `id` that repeats nowhere in its list. Captions, quotes, questions and answers come in Vietnamese and English. An empty list leaves its section off the page; a moment with no image is a grey tile. The mock's moments have no image, its four testimonials come twice, and its answers are provisional: Vivimoon owes the pictures and the text. (`app/[locale]/loyalty/club.test.tsx`)
- Backend keeps the tier table and the lookup result in step: the thresholds, and what `next.benefit` and `topTierBenefit` promise, are the table's. The mock builds all of them from one tier list. (`app/api/loyalty/lookup/route.test.ts`)
- Backend decides who is a member, which orders count as spend and where the thresholds sit. The mock counts delivered orders toward the Loyalty Phone, member and guest alike (ADR-0044), against the four thresholds the design draws (0₫, 1.500.000₫, 5.000.000₫, 10.000.000₫).
- The lookup code is a code request with the purpose `lookup`. It is always sent, so the form never reveals whether a number is known. Verifying it signs nobody in, creates no account and joins no guest orders; it answers with a `lookupToken`, which the storefront keeps in the page's memory only and sends with each lookup until the page is left or reloaded.
- Backend decides how long a token opens its phone, and refuses with `phone_unverified` once it has expired; the storefront then hides the result and asks for a new code. The mock keeps it 30 minutes.
- A tier's discount is applied by the pricing endpoint and its birthday offer by the backend; the storefront only shows the lines it is given.
- A signed-in member needs no code for their own phone: the session unlocks the result, on the Loyalty Lookup page and in the Account Menu's tier card. Another number still needs its code.
- `GET /api/loyalty/lookup` answers the signed-in member's own result, in the same shape, from the session alone, and `unauthorized` with no session. The page reads it as it opens. Neither lookup read carries or spends the tier-up notice; only `GET /api/loyalty` does. (`app/api/loyalty/lookup/route.test.ts`)
- The spend panel's bar fills to the holder's tier plus `progress` of the way to the next, and its message is the API's amount and benefit line. `updatedAt` is when the figures were read ("Cập nhật lúc"), shown on Vietnam's clock. "Tải lại" asks the `POST` again for the phone shown: a refusal hides that result and asks for a code, any other failure keeps it.
- For the Account Menu the response also carries the four tiers in order, the top tier's benefit line, and a tier-up notice to show once ("Chúc mừng bạn đã lên hạng ..."). Backend decides when a tier-up is announced. The account sidebar's progress bar is the optional `member.progress` (0 to 1, the share of the way from the member's tier to the next; absent on the top tier, which draws it full); the front end works out no spend share. (ADR 0041)
- The Account Menu's voucher count is the number of vouchers the wallet returns.
- Testimonials, the "Vivimoon moments" pictures and the FAQ arrive as content.

## Knowledge and support

The storefront shows Articles, Makeup Looks, FAQ Entries and Policies as they arrive, in the order received. It holds no selection or ordering rule of its own. (ADR-0032; GLOSSARY "Lead Article", "Makeup Look", "FAQ Entry", "Policy")

- Backend decides which Article is featured ("NỔI BẬT") and returns it apart from the list. The mock returns the newest.
- Backend decides the order of Articles and pages them: 12 a page for desktop, 6 at a time for the mobile "Xem thêm bài viết" button. The response carries the total.
- An Article's body and a Policy's body are a list of blocks: paragraph, subheading or picture. No markup.
- Backend decides which Articles are related to an Article. The storefront shows the first three; the mock returns the newest others with the same Reading Theme.
- A Makeup Look carries a picture, the lens it wears and, when there is one, a video. The storefront shows the play control only when a video is present.
- The lens count in an article's closing banner is counted from the collection it opens, never authored.
- Backend supplies the FAQ Entries and their order. The mock returns the eight questions the design draws.
- Backend supplies the six Policies by name (`returns-warranty`, `shipping`, `payment`, `privacy`, `membership`, `terms`): title, optional picture, body. The mock holds the returns text the design draws; the other five have no text in the design yet.
- Return and warranty terms are Policy content. The storefront states no window of its own.

## Products Home and the product list

Products Home and the product list show what they are given. The storefront holds no tile, count, option list, ordering or power rule of its own. (ADR-0036; GLOSSARY "Products Home", "Listing", "Quiz", "Default Rx")

- One read returns Products Home (`productsHomeSchema`): hero slides (picture with its words for a screen reader, the path it opens); Occasions and makeup looks (id, label, picture, the filter the tile applies); featured lenses (the product, an eyebrow, a text, a picture, three specs); colour and duration tiles (id, label, count, lens pictures, filter); VIVIMOON TV items (id, video if there is one, poster, the product, its tags: each a label, and for a colour tag optionally `color: { text, background }`, the `#rrggbb` text colour and fill the desktop card draws it in, ADR-0041); the returns banner picture with its words. Any list may be empty, and the returns banner absent: the page then leaves that section out.
- "The filter a tile applies" is a filter group id and one option id of that group, an option the Listing read lists. A tile's count is the total the product list answers with that one filter on, so the number on the tile is what the shopper lands on. A duration tile draws no lens pictures (its list is empty in the mock), and its label is a number then a unit ("1 Ngày"), which the tile sets in two sizes.
- The Listing read (`GET /api/products`, and `GET /api/collections/:slug` for one Collection) takes the Collection, the filters, the sort, the page and the Default Rx, and returns the Collection, one page of 8 lenses, the total and the page it served. A page past the end is answered with the last page. It carries no counts per option.
- It also returns the eight filter groups, in order, each with its options in order: an id, a label in both languages, for Dòng lens a description line, for Màu sắc a lens picture. The groups are Dòng lens (`material`), Màu sắc (`color`), Hạn sử dụng (`replacement`), Đường kính (`diameter`), Phong cách makeup (`makeupStyle`), Bộ sưu tập (`series`), Dịp sử dụng (`occasion`), Khoảng giá (`price`); each group's id is also its query parameter, holding picked option ids separated by commas. Dòng lens holds one id. Option ids are the backend's and hold no comma; a colour family is one id, and "Trong suốt" is an option of Màu sắc. An id the backend does not list matches no lens. Backend decides which collections, Occasions, diameter ranges and price ranges exist and what each matches; the mock returns the drawn ones.
- A Collection carries its title and banner picture.
- Backend decides what each sort value orders by: `default`, `bestselling`, `newest`, `price-asc`, `price-desc`, `discount`. The mock's default is best-selling. `page` is a whole number from 1.
- The Default Rx arrives as `rx=L,R`, each eye a sph of 0 to -10 in 0.25 steps; 0 for an eye means any power for that eye, and the storefront sends no `rx` when both are 0. Backend decides what a Default Rx does to the list, hide or rank, and which powers the two dropdowns offer (the read returns them as negative sph; 0 is always offered besides). The mock hides a lens not stocked in both powers and offers the myopia powers it offered before.
- A lens carries the discount percentage and the one badge its card shows. The storefront works out neither.
- A lens carries the price its card shows (`cardPrice`: amount and currency). Backend decides which variant that is; the card's discount percentage describes that same variant, so the price and the "-28%" never disagree. The mock takes the cheapest variant. A lens without one shows no price on its card.
- A lens in the Listing read carries a picture for each of the list's views (`cardImages`: close-up, eye, face). Backend decides which picture; the mock names one of the lens's own pictures for each view on two lenses. A view with no picture shows the lens's first picture.
- The Quiz read (`GET /api/quiz`) returns three questions; each option carries an id, a label in both languages and the filters it applies (a filter group id and one option id each, as the Listing read lists them), which may be none, and a colour option may carry the colour dots the section draws beside its label. There is no submit call. The mock returns the drawn questions and maps colour tone to Màu sắc and "lens ngày / lens tháng" to Hạn sử dụng; "lens không độ / lens cận" applies no filter.

## Quick-add and the product page

The buy box and the product page show what the product read returns. The storefront holds no stock, power or selection rule of its own. (ADR-0037; GLOSSARY "Quick Add", "Gift Box", "Recently Viewed")

- A lens carries `powers`: the list of powers its chips show, in order, one list for both eyes, each `{ sph, available }`. `sph` is a stocked step in its stored form, 0 or below (the chip writes its magnitude, `-1.25` shows as "1.25"); `available` says whether it can be bought now, and a power that cannot is a disabled chip. A lens with none available is sold out: every chip and both buttons are disabled. Backend decides which powers a lens lists and which can be bought. The mock offers the drawn powers (0, 0.5, 1, then 0.25 steps to 5, then 0.5 steps to 8) as far as the lens's range reaches, and marks 3.5, 4.75, 5.5, 6, 6.5, 7 and 7.5 not available so the drawn frames render.
- The buy box, its price and the Cart Line use the product's first variant only; a lens with several variants shows and sells only its first (ADR-0037).
- A lens's `images` are its gallery, in order: the product page shows them and nothing else. A picture appears once in it. There is no separate gallery read; `GET /api/products/[slug]/gallery` is deleted.
- A lens may carry a Gift Box (`giftBox`): a title and a list of items, each in both languages, and a picture. Absent, the page shows none. Backend decides which lenses carry one and what is in it. The mock gives the drawn one ("Mua lens 6 tháng, tặng Kits yêu mắt", four items) to the 6-month lenses.
- A lens may carry `details`, "Mô tả sản phẩm": `table`, the seven values the table shows (`name`, `powerRange`, `material`, `expiry`, `color`, `productLine`, `origin`); `texts`, the three texts (`features`, `choosingPower`, `useAndCare`), each an optional opening paragraph `intro` and a list of `lines`; and an optional `image`, the picture in the desktop panel's white box, left out when absent. Every value and line is in both languages. The table's row names are the storefront's. Absent, the page leaves the section out. The four figures above the table are not in `details`: water content, GDIA and DIA are the lens's `specs`, and hours a day is `comfort.wearHours`; a figure with no value is left out. The mock gives the drawn description to the 6-month lenses.
- The product page reads the returns banner, the picture Products Home shows with its words, from the discovery resource on its own (`getReturnsBanner`), not the whole Products Home read. Absent, the page leaves it out.
- "Lens này có êm không?" is the lens's `faq`: each entry an `id`, its question and its answer in both languages, in the backend's order. Ids do not repeat. None leaves the section out.
- A lens may carry `makeupTones`, "Tông make up gợi ý": each tone an `id`, a `title` and a `text` in both languages, and a picture (`image`), a cut-out the card pins to its corner, so a transparent PNG. Ids do not repeat. Absent or empty, the page leaves the section out. The mock gives the drawn tones, and the drawn buyers' photos, to the 6-month lenses, Hazel and Mystic. The storefront holds no tone names of its own.
- A lens may carry `buyerPhotos`, "Đánh giá từ người mua": a list of pictures, each `{ id, image }`, ids not repeating. Backend decides which and in what order. A photo opens nothing. Absent or empty, the page leaves the section out.
- "Video cận chất" is the lens's `videos`. Each clip may carry `video`, the file its card plays in place (ADR-0041); without it the card shows its poster and no play control. The storefront shows neither the clip's `url` nor its `views`. None leaves the section out.
- Backend decides which lenses are "Có thể bạn cũng thích"; none leaves the section out.
- Recently Viewed is kept on the device: the last 8 lenses opened, newest first, each once. The storefront reads them through the Listing read with `ids`, the product ids comma-separated (`GET /api/products?ids=a,b`), which answers only those lenses, at most 8, in one page; an id the catalog no longer holds is simply not returned. The storefront shows them in its own order and skips the missing; a failed read leaves the section out. Recently Viewed is the only caller of `ids`.
- The storefront shows no stock count. A quantity that cannot be supplied is refused by pricing, as an unavailable line.

## Site shell

The header and footer show what they are given. The storefront decides no list, range or category of its own. (ADR-0034; GLOSSARY "Lens Facet", "Site Shell")

- The product-menu read (`catalog.getProductMenu`, read by the shell on the server) returns four groups in the drawn order: Màu sắc, Hạn sử dụng, Đường kính (GDIA), Phụ kiện. Each group carries its values in order. A value has a label in both languages and the filter it applies: a filter group id and one option id of that group (`color`, `replacement` or `diameter`), the same shape a Products Home tile carries. A colour also carries its swatch picture. A Phụ kiện value carries its accessory category instead of a filter and opens the accessory page.
- The three lens groups are built from the same filter groups the Listing read returns, each option in the Listing's order, so a menu row never opens a filter the list does not have. A label may differ where the menu draws its own word: the menu says "Không màu" for the option the filter column calls "Trong suốt", and "Đường kính (GDIA)" for the group the filter column calls "Đường kính (DIA)".
- Backend decides which colour families, diameter ranges, durations and accessory categories exist. The mock returns the drawn ones: five colour families; 1 ngày, 1 tháng, 3 tháng, 6 tháng; 13.0 - 13.5, 13.5 - 14.0, 14.0 - 14.5; Nước ngâm lens, Nước nhỏ mắt, Hộp & dụng cụ. The drawn diameter ranges overlap at 13.5 and 14.0, so backend decides which range holds such a lens.
- An accessory carries a category. Three are drawn.
- The Search panel's Suggested Categories (`/api/search/suggest`) each carry their name in both languages, group first ("Màu sắc: Nâu"); the storefront shows it as given.
- The announcement bar's claims are fixed text. Its "300.000₫" must stay equal to the free-shipping threshold the pricing endpoint applies; if the claims are to change without a release, backend supplies them.
- Backend supplies the stores (two are drawn: Hà Nội and TP.HCM), the hotline, the email, the three social addresses, the company name and licence line, and the Bộ Công Thương registration link. Until they arrive the social icons and the badge are not links.
- The number on the cart badge is the count of what the cart holds.

## Cart and checkout

The storefront shows the lines, rows and totals it is given and adds up no money of its own. (ADR-0003, ADR-0038)

- The pricing response carries, for each line, its discount percent when it has one (the "-28%" mark), a whole number from 1 to 99. The mock copies the product card's percent.
- The power options of a lens line in the cart come from the product read (`GET /api/products?ids=`, each lens's `powers` with which can be bought now), not from the pricing response. Backend decides which powers can be bought.
- It carries one total for "Giảm giá" (`saved`), and that total split into the product discount (`productDiscount`, optional: what comes off the subtotal that is not the Voucher) and the Voucher discount (`discount`) with its code in `appliedVouchers`. `saved` is the sum of both. The cart's summary "Giảm giá" and the bar's "Tiết kiệm" both show `saved`; the mobile "Chi tiết thanh toán" sheet shows the split, leaving out a part that is 0 or absent. The mock's product discount is the Bundle saving plus the Spend Tier discount.
- It carries `freeShipping`, the free-shipping threshold and the amount still missing (`missing`), both positive, only while free shipping is not reached. The storefront draws the Freeship bar from these two figures and leaves it out once they are absent. Backend decides the threshold.
- It lists every Voucher open to the shopper, in the order to show: each with `usable` (absent reads as usable) and, when only spend is missing, `missing`, the amount still needed. Usable ones come first. Each carries its terms as text (`description`, in the shopper's language), which "Điều kiện" shows. Backend decides whether a guest may use a picked or typed code, and refuses a code the shopper outgrew or that expired: the cart then shows the reason and drops its pick, so the best Voucher applies. The storefront keeps the picked code on the device between visits.
- Backend decides which Gift comes with which line. A Gift tied to a line is shown under it; one tied to none is shown as its own row.
- Shipping Options (an id and the label shown, such as "Hoả tốc (1-2 giờ)") are available before an address is typed. The fee arrives in the total once the address and the picked option are sent. Backend decides where each option is offered. The mock offers Hoả tốc and Thường. The storefront reads them on the server from the shipping module's options read (`options(locale)`, a list of `{ id, label }`; no new route) and draws one card each, with the lightning for the id `express` and the truck for any other. The pricing request carries `shipping: { province, optionId }` only once both are picked.
- Cancelling an order undoes no spend: only a delivered order has counted. Backend takes a returned order's total back off its Loyalty Phone and counts neither cancelled nor returned orders (Figma note `1290:26063`); no mock order returns. (ADR-0044)
- Address: no `district`, no `label`. A saved Address takes an optional `email` on create and patch (a patch with `""` removes it; a patch without the field keeps it); checkout and the order address do not use it.
- The address list carries the most an account may save (the design writes 10) with the Addresses: `GET /api/account/addresses` answers `{ addresses, limit }`, as do the other address routes. Backend refuses one more with a conflict, and refuses to delete the default Address (the mock answers `conflict`, 409). The Address Book greys "Thêm địa chỉ" at the limit and offers no "Xoá địa chỉ" on the default.
- `GET /api/locations` supplies the provinces and, for a province, its wards. Addresses have two levels; there is no district.
- The checkout read (`GET /api/checkout`, members only, else `unauthorized`) answers `{ address? }`: the one Address a member's checkout starts with (`recipient`, `phone`, `line1`, `ward`, `province`, optional `email`), with `ward` and `province` as names from `GET /api/locations`. Backend chooses it; the page only fills it in, and leaves the form empty when there is none. The mock answers the default Address, else the address of the member's most recently placed Order. (`app/api/checkout/route.test.ts`)
- An order request carries `loyaltyPhone` (required, a Vietnamese phone) and `shippingOptionId` (required), apart from the recipient's phone. The order's total counts toward its tier once delivered, for a guest and for a member (ADR-0044).
- The storefront sends no notification channel and no "spend points" flag. Backend decides both.
- The success read (the order by code) may carry `loyaltyCard`, a title and a body in the shopper's language; the page draws them and works out nothing. Backend decides whether to send it and what it says. The mock sends one card to a member and a guest alike ("Bạn sắp lên hạng Vip Vilenser", the amount left to the next tier). Whoever holds the Order Code reads it (ADR 0022), so what it may tell about the Loyalty Phone's tier, a guest's progress included, is the backend's call. Order Lookup does not carry it. (ADR 0041)
- The order no longer carries a notification channel.
- Backend decides when a QR transfer counts as paid. The mock marks it paid when the shopper presses "Chuyển khoản thành công".
- An unpaid QR order can be cancelled with its Order Code alone, from the QR page (the payment route's `cancel` action; `cod` is gone). The mock allows it for an unpaid QR order, an expired one included, and refuses a paid, COD or already cancelled one. Backend decides whether to allow it. Cancelling from order tracking still needs the signed-in owner.
- Backend decides which products fill "Mua thêm để được freeship", "Khám phá sản phẩm" and "Có thể bạn cũng thích". The mock returns best-sellers.
- The storefront no longer pre-picks a member's last payment method; saving it at placement is the backend's to keep or drop.

## Account pages

The account pages show what comes back and hold no rule about orders, vouchers or limits. (ADR-0039; GLOSSARY "Order Action", "Voucher Wallet")

- The account says whether its birthday is locked (`dobLocked` on the account read; absent reads as not locked, and the page never infers it from a birthday being present). The first save of a birthday locks it; backend refuses a second change with `conflict` and `field: "dob"`, and the page shows its own words for it (the locked-birthday line) as a red toast; any other refusal of a save shows the page's general "could not save" line, never the API's message. Saving the same day again is no change. The mock plays this rule in `mockAuth.updateUser`.
- A member's name is 2 to 50 characters after trimming; the page checks it only when the name has been changed, before sending, and backend checks it again.
- Backend refuses a birthday after today (a validation error; the birthday stays unlocked), so a future day is never saved and locked. The page checks it before sending too, on the member's own today; backend must allow the member's today in any time zone (the mock allows up to UTC+14) and plays the rule in `accountPatchSchema`.
- Backend cannot unset an email or a birthday: a patch never clears one. The page treats a cleared email or birthday as no change.
- Changing a password (`PATCH /api/account` with `password` and `currentPassword`): a wrong current password answers `wrong_credentials` (with `triesLeft`), never `unauthorized`, because the browser client reads `unauthorized` as an ended session and signs the member out of the page. Backend decides how many wrong tries lock it and for how long (the design writes 5 tries and 15 minutes, counted with sign-in's); the lock answers `rate_limited` with `lockedUntil`, and the page words it from that time. A new password equal to the current one answers `same_password` (`field: "password"`). Backend also signs the other devices out. An account without a password (`hasPassword: false` on the account read) sets one without giving a current one.
- The order list (`GET /api/orders?status=&page=`) takes a tab (`all`, `pending`, `packing`, `shipping`, `delivered`, `cancelled`) and a page, and returns `{ orders, page, pageCount, counts }`: 10 orders a page and a count for every tab, `all` included (the design draws six tabs). Backend decides the order and which display status each order status belongs to; the mock returns newest first, filters by the same mapping (placed; confirmed and packed; shipped and out for delivery; delivered; cancelled; a returned order is under `all` only) and answers the last page for a page past the end. A malformed `status` or `page` reads as `all` and 1.
- Each Order carries the Order Actions it allows (`actions`, from `cancel`, `received`, `return`, `buy-again`). Backend decides who may cancel, when a return is offered, and when an unpaid QR or MoMo order is cancelled by itself (the design writes 15 minutes). The mock allows cancel while `placed`, `confirmed` or `packed`; buy again while `confirmed` or `packed` (frames `1327:67051`, `1424:103645`), `delivered` or `cancelled`; received while `shipped` or `out_for_delivery`; return when `delivered`; nothing when `returned`. The history list (`GET /api/orders`) leaves `buy-again` out of an order that can still be cancelled, so only its detail offers it (note `1355:26380`). The public order of Order Lookup carries no `actions`. (`lib/api/resources/orders/mock.test.ts`, "the Order Actions an order carries")
- Each Order carries its subtotal, discount, shipping fee and total, and may carry `salesChannel`, the sales channel as display text in the shopper's language ("Website"), shown as "Nền tảng" on a phone. It is optional and display-only (ADR 0041): the page derives nothing from it, and an order without it draws no such row. The public order of Order Lookup keeps it, and carries no `actions`. The mock sends "Website" on every order. (`lib/api/resources/orders/mock.test.ts`)
- Cancelling (`POST /api/orders/{id}/cancel`) takes `{ reason, note? }`: `reason` is one of `change-product`, `change-address`, `duplicate`, `better-price`, `other`; `note` is required for `other` (trimmed, 1 to 200 characters) and absent for the rest, else `validation_failed`. It answers the updated order, with its new `actions`. The mock allows it while the order is `placed`, `confirmed` or `packed` and refuses any other status with `conflict`, and another member's order with `not_found`; it does not keep the reason or the note, which backend does for the shop. Backend returns the order's Voucher to the wallet if it is still valid and makes any refund. (`app/api/orders/[id]/cancel/route.test.ts`)
- "Đã nhận được hàng" (`POST /api/orders/{id}/received`, no body) marks the signed-in member's `shipped` or `out_for_delivery` Order `delivered` and answers it with its new `actions`; any other status is `conflict`, another member's order `not_found`. Backend also marks an Order delivered when the carrier reports delivery. (`app/api/orders/[id]/received/route.test.ts`)
- The Voucher Wallet (`GET /api/vouchers?tab=`, `tab` one of `available`, `used`, `expired`; a malformed or absent one reads as `available`) returns `{ vouchers, counts }`: the vouchers of that tab in the order backend wants them shown (the page does not sort), and a count for every tab. Each voucher is the `Voucher` with its `status` (`active` is "Có thể dùng", then `used`, `expired`) and, all optional and display-only (ADR-0041): `daysLeft` when it is close to expiry, `terms` (the lines of the terms pop-up; the page shows the description when there are none) and, for a used one, `usedOn` `{ orderId, orderCode, usedAt }`. The Account Menu's badge reads `counts.available` and the welcome step lists the vouchers of the default tab, so one read serves all three. Backend decides what arrives by itself (welcome, tier, birthday, promotions), the sorting, when "close to expiry" starts (the design writes 3 days; the mock sends `daysLeft` within 3 days) and how long used and expired ones stay (the design writes 90 days). A voucher flagged active but past its date is listed as expired. (`app/api/vouchers/route.test.ts`)
- Saving a code (`POST /api/vouchers` `{ code }`; the backend trims and uppercases it, 1 to 40 characters, else `validation_failed`) answers with the wallet voucher, which then leads the "Có thể dùng" read and raises `counts.available`; `not_found` ("Mã không tồn tại hoặc đã hết hạn") for an unknown or expired code and `conflict` ("Mã này đã có trong ví") for one the wallet holds in any tab. The page shows its own words for these two codes (both languages) and a generic red toast for any other failure; the backend decides which codes can be saved and when a saved voucher expires (the mock: `VIVI15` and `THANKYOU20`, 30 days). (`app/api/vouchers/route.test.ts`)
- The address list carries the most an account may save (the design writes 10). Backend refuses one more, and refuses to delete the default.
- Every address read and write answers the list with the default Address first (the frames draw it first and the page shows the API's order); the others keep the order they were added in. The page asks for no sorting. The mock sorts in `withLimit` (`app/api/account/addresses/addresses-routes.test.ts`, "answers the default first").

## About page

The About page shows what it is given and holds no text, figure or picture of its own. (GLOSSARY "About")

- One read returns the page: the opening (a title in two lines, a text, pictures), the figures (a value as text, such as "30", "50k" or "12 năm", and a caption), the story (title, paragraphs, pictures), the brand philosophy (title, and cards of a title, a text and a picture) and the beliefs (title, a picture, and items of a title and a text).
- Every text arrives in Vietnamese and English.
- Backend decides the figures, how many pictures the opening and the story carry, and every order. The mock returns what the design draws: three figures, four opening pictures, six story pictures, three cards and four beliefs.
- Vivimoon supplies the 14 pictures. Until they arrive the mock returns a grey stand-in for each.

## Provisional values

These are the mock's placeholders, pending Vivimoon's real rules.

- Spend Tier thresholds and rewards: free shipping from 300.000₫, a Gift from 500.000₫, 50.000₫ off from 800.000₫. (GLOSSARY "Spend Tier"; `lib/api/resources/pricing/spend-tiers.ts`)

## Open questions for the backend

- Should `POST /api/orders` accept the total the shopper saw in the price preview, and refuse the order when the placed total differs? Today the order request does not send it; the frontend instead blocks "Đặt hàng" until the preview is current (#299).
