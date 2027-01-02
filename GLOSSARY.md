# Vivimoon

A contact-lens and eyewear e-commerce storefront for the Vietnamese market, built as a frontend against a mocked API that mirrors Vivimoon's real backend contract.

## Language

**Voucher**:
A discount currently valid to apply to a cart. In the cart every shopper sees the same currently-valid list, filtered by status, expiry and (for member-only Vouchers) sign-in. A member's own saved and issued vouchers are the Voucher Wallet. The best one is pre-selected; the shopper may switch to another from the list or type its code, in the cart only (ADR-0038). The picked code is kept with the cart; the account wallet's "Dùng" sets it and sign-out clears it. At most one Voucher applies per order.
_Avoid_: Coupon, promo code, claimed voucher

**Voucher Wallet**:
A member's own vouchers, on the account page "Ví Voucher": those the backend issued and those the member saved by code, each in one of three states (có thể dùng, đã dùng, hết hạn). A used one names the order it was spent on. "Dùng" hands the cart a picked code; whether it applies is still the pricing endpoint's answer (ADR-0039).
_Avoid_: Voucher list, my vouchers, coupon wallet

**Favorites**:
A shopper's saved list of Product references. A favorite whose Product has since left the catalog is silently omitted from the list rather than shown as unavailable.
_Avoid_: Wishlist, saved items

**Address**:
A shopper's saved Vietnamese shipping address, in two levels: Tỉnh/Thành phố and Phường/Xã, then the street (ADR-0038). It may carry an email, which is optional. Exactly one saved Address is the account's default, and the first one saved becomes it. The default cannot be deleted; the shopper makes another Address the default first (ADR-0039), so an account with saved Addresses is never left without one. The backend sets how many an account may save.
_Avoid_: Shipping address, delivery address (same concept — Address)

**Address Book**:
The pop-up that lists a member's saved Addresses and adds, edits, deletes and sets the default. Checkout opens it to fill the form; the account pages use the same one (ADR-0038).
_Avoid_: Address cards, address manager

**Rx**:
A shopper's per-eye contact-lens prescription, captured at add-to-cart as line metadata rather than a purchasable product variant. A `single` Cart Line's Rx is one `sph` with no eye (ADR-0023). `sph` is always present; `cyl`/`axis` apply only to toric lenses (deferred past M2 — no selector collects them yet, see ADR-0004) and `add` (banded low/mid/high, not a numeric power) only to multifocal lenses. Rx is fully decoupled from the product taxonomy (ADR-0010): the Rx rules branch on their own `rxLensTypeSchema`, and the buy box collects `sph` alone, so no Product can reach the toric/multifocal branches until a real line for them exists.
_Avoid_: Prescription, power

**Default Rx**:
A per-eye `sph` a shopper keeps as their standing answer, shown to shoppers as "Độ cận của bạn". A member's lives on the account (collected by the welcome step, editable from the product list's power box); a guest's lives on their device. The product list sends it with every request; whether lenses without that power are hidden or ranked lower is the backend's answer (ADR-0036), and the mock hides a lens not stocked in both eyes' powers. It also pre-fills the power chips at add-to-cart, pair first, leaving an eye with nothing chosen when its own is not offered or it is 0 (ADR-0037), but it is not an Rx: it never travels with a Cart Line on its own. Myopia only; no `cyl`/`axis`/`add`. Which powers are offered is the backend's.
_Avoid_: Eye power, độ cận (in code), saved prescription

**Product Line**:
Vivimoon's own lens technology/marketing category for a Product — trong suốt (clear), có màu (colored), or vân nhũ (glitter-textured colored) — matching the real storefront's own 3-way split. The `productLine` field, which replaced the old `type` field (`clear/colored/toric/multifocal`). Orthogonal to Rx: a Product Line never implies anything about prescription complexity (ADR-0010).
_Avoid_: Lens type, category

**Cart Line**:
A single entry in the cart, identified by its variant, its Purchase Unit and its Rx — not by variant alone. The same lens variant at two different prescriptions, or bought singly versus as a pair, is two distinct Cart Lines, each surviving a reload separately. Its quantity counts Purchase Units. A shopper may tick or untick each Cart Line; only ticked lines go to checkout, and unticked ones stay in the cart. A paid order takes out what it was placed with and nothing added since: a line raised from 1 to 2 after an order of 1 keeps 1. A line lowered and raised again counts as the same lenses; one deleted and added again does not.
_Avoid_: Line item, SKU line

**Purchase Unit**:
How a lens Cart Line is bought — **single** (1 chiếc: one lens, one `sph`, no eye attached) or **pair** (1 đôi: two lenses, a left and a right `sph`). A lens's listed price is always per single lens; a pair costs two. Accessories have no Purchase Unit (ADR-0023).
_Avoid_: Mode, buy-as, pack size

**Product Kind**:
Whether a Product is a **lens** or an **accessory** (solution, eye drops, case and tools, cleaning combo). Only lenses carry a Product Line, an Rx, a Purchase Unit or appear in collection listings; accessories are sold from the cart.
_Avoid_: Category, product type

**Bundle**:
An offer to buy a lens together with chosen accessories at a combined price below their separate prices ("Mua kèm tiết kiệm hơn"). The storefront no longer offers one (ADR-0037); the pricing rule is the backend's to keep or drop.
_Avoid_: Combo (in code), cross-sell

**Quick Add**:
The buy box opened from a product card without leaving the page: a dialog on desktop, a bottom sheet on mobile, titled "Xem nhanh sản phẩm" as the frames draw it. It is the same buy box as the product page's (ADR-0037).
_Avoid_: Quick view, quick buy

**Gift Box**:
The product page's block naming what comes free with a lens ("Mua lens 6 tháng, tặng Kits yêu mắt" and its items). Content the backend attaches to a product; it is shown, not priced, and is not a Gift.
_Avoid_: Gift (that is the 0₫ line a Spend Tier adds), promo

**Recently Viewed**:
The products a shopper opened on this device, newest first, shown as "Sản phẩm bạn đã xem" on the product page. Kept on the device, for guests and members alike (ADR-0037).
_Avoid_: History, viewed products

**Spend Tier**:
A cart-subtotal threshold that unlocks a reward — free shipping, a free Gift, or an amount off. The cart shows progress toward free shipping only (ADR-0038); the other rewards apply without being advertised. Thresholds are provisional pending Vivimoon's real promotion rules.
_Avoid_: Milestone, free-shipping bar

**Gift**:
An item added to an order at 0₫ because the order qualifies for it — by a Spend Tier or by containing a particular Product. It is shown under the Cart Line it comes with, or as its own line when it comes with none, is never chosen or removed by the shopper, and is not a Cart Line.
_Avoid_: Freebie, gift with purchase (in code)

**Buy Now**:
A buy box action, on the PDP and in Quick Add, that takes the shopper's current Rx selection straight to checkout as a single-line cart, leaving their existing Cart untouched.

**Order Code**:
The random code a shopper reads back for an Order (e.g. `VVM-…`). It is a bearer secret: anyone holding it can look the Order up in full (ADR-0022), so it is never sequential, and Order Lookup masks it for anyone but the owner who came by the Carrier Tracking Code.
_Avoid_: Order number, order ID (the internal `id` is a different thing)

**Order Action**:
Something a shopper may do to an Order now: cancel, confirm it was received, return, buy again. Each Order carries the ones it allows, and the order card and the order detail draw exactly those; Order Lookup draws none (ADR-0039). The storefront holds no rule about which status allows what.
_Avoid_: Order button, status rule

**Display Status**:
One of the five names an Order shows on its pill and its tab in the order history: Chờ xác nhận, Đang đóng gói, Đang giao, Đã giao, Đã huỷ. Each covers one or two of the eight order statuses by one mapping (ADR-0039); a returned Order keeps its own label and has no tab.
_Avoid_: Tab status, status group

**Order Lookup**:
The public Track Order page: an Order Code or a Carrier Tracking Code in, the Order shown inline — or "not found" — out. No phone/email, no emailed link. By the Order Code anyone sees the whole Order; by the Carrier Tracking Code only the signed-in member who owns it does, and anyone else sees nothing of who it is for (ADR-0022). It draws no Order Actions: the signed-in member who owns the Order gets one link to its order detail, anyone else none (ADR-0039).
_Avoid_: Tracking link, track request

**Carrier Tracking Code**:
The shipping carrier's own waybill number for an Order (e.g. `SPX…`), present only once the Order has shipped. Distinct from the Order Code: it is printed on the parcel, so it is not a secret. Order Lookup takes it too, and hides who the Order is for from anyone but its owner (ADR-0022).
_Avoid_: Tracking number, mã vận đơn (in code)

**Loyalty**:
A member tier (hạng thành viên: Thường, Vilenser, Vip Vilenser, SVip Vilenser), earned by the total spend kept per Loyalty Phone: the totals of delivered orders, added up for life, cancelled and returned orders left out. A member's tier is the tier of their account's phone. There are no points (ADR-0044). The tier, the total spend and what each tier grants are supplied by the backend. A member tier is not a Spend Tier, which is about one cart.
_Avoid_: Rewards, points, points program

**Loyalty Lookup**:
The public page where a phone number, once verified by a one-time code, shows that phone's member tier and total spend. It signs nobody in and needs no account; the code opens that phone only, for a limited time, and a signed-in member's own phone needs none.
_Avoid_: Points lookup, tier check

**Account Menu**:
The panel a signed-in shopper opens from the header's account icon: a greeting, the member tier card, the birthday banner while the account has no birthday, and one list of rows (account info, order history, voucher wallet, address book, Favorites, change password, sign out). The account pages' sidebar is built from the same list. It is the only account menu on mobile.
_Avoid_: Account hub, side menu (in code), account drawer

**Loyalty Phone**:
The phone number whose spend counts toward a tier: typed at checkout as "Số điện thoại tích hạng thành viên", apart from the recipient's phone. An order counts toward it once delivered (ADR-0044).
_Avoid_: Points phone, member phone

**Shipping Option**:
A way to deliver an order that the shopper picks at checkout, such as Hoả tốc or Thường. The backend supplies the options and the fee.
_Avoid_: Shipping method (in copy), delivery type

**Review**:
A shopper's rating and write-up of a product, copied from a marketplace listing (a Mirrored Review). Members no longer write Reviews on Vivimoon (ADR-0026, superseded in part); the product page shows only buyers' photos (ADR-0037).
_Avoid_: Rating (that's one field of a Review), comment

**Mirrored Review**:
A Review copied from a Shopee or TikTok listing, keeping its source.
_Avoid_: Imported review, external review

**Review Moderation**:
The check every Review written on Vivimoon passed before it was published. Retired with writing Reviews (spec #425); the term stays for the stored `status` of a Review.
_Avoid_: Approval (on its own), review queue

**Eye Enlargement**:
A banded visual-effect rating (natural / subtle / noticeable / dramatic) derived from a lens's graphic diameter — the colored/graphic-zone diameter, distinct from its total diameter — never a stored product attribute (see ADR-0011). It was shown only in the comparison view, retired by ADR-0037; its computation was deleted in #381, and ADR-0005 and ADR-0011 are retired with it.
_Avoid_: Enlargement factor, magnification

**Lens Viewer**:
The product page's gallery: the lens's pictures (its `images`, in order) and nothing else (spec #384). It is a carousel: a finger or a mouse drag swipes the pictures, round the ends, while the counter and the arrows stand still (#615). Desktop draws a column of thumbnails beside the main picture, with previous and next arrows on it; a phone draws the picture full width with the counter "{current}/{total}" and a row of thumbnails under it. The view tabs, the video slide, the tone chips and the separate gallery read are gone.
_Avoid_: Multi-Context Viewer (the old tabbed viewer)

**Quiz**:
Three questions answered on a card (lens không độ or cận, colour tone, lens ngày or lens tháng), each answer a filter on the product list. The card sits on Products Home, in the product list's grid and on the Knowledge list. It scores nothing and recommends nothing: the questions, their options and the filter each option applies arrive from the API (ADR-0036).
_Avoid_: Lens-Matching Quiz, Quiz Match and quiz results (removed with the Finalize UI)

**Occasion**:
A moment a lens is chosen for, such as Hằng ngày, Kỷ yếu, Dự tiệc or Cô dâu. An Occasion is a filter value on the product list and a tile on Products Home that opens the list with that value on; it is not a Collection and has no page of its own (ADR-0036). Which Occasions exist is the backend's. Distinct from the Reading Theme "lens theo dịp", which files Articles.
_Avoid_: Moment, khoảnh khắc (in code), event

**Listing**:
The set of lenses a Collection page shows, which a shopper can filter, sort and page through by number. A Listing starts from a Collection; that and the sort are what the Listing is, and survive "Xoá lọc", while the filters only narrow it. Its whole state (filters, sort, page, photo view, Default Rx) lives in the page's URL, so a shared link opens the same Listing. How many lenses a page holds is not in it, so a shared page number can open on other lenses (ADR-0036). The product list, "Tất cả mẫu lens", is the Listing of the `all-lenses` Collection.
_Avoid_: PLP (in prose), results page, product grid

**Search**:
Finding lenses and Articles by typing words. A Search's results are a page of their own, split into lenses and Articles; it is not a Listing, so its lenses can be sorted and paged but not filtered. What a Search matches, and in what order, is the backend's answer; the storefront shows it as received. A Guide, an FAQ Entry and an accessory are never results.
_Avoid_: Query (the typed words, not the concept), lookup, tìm kiếm (in code), Suggested Category (removed with the Finalize UI)

**Opening Content**:
What Search shows while there are no words to answer: the popular keywords and four best-selling lenses, which the backend supplies. The search panel shows it before anything is typed, together with this device's recent searches, and the results page shows it when a Search finds nothing. In code it is `opening`, of type `SearchOpening`.
_Avoid_: Default content, empty state (the block that says a kind has no results), suggestions (what the panel shows while typing)

**Home**:
The storefront's front door: two picture panels, one opening About and one opening Products Home, above the footer. Home carries no header, menu, search, account or cart; it only sends the visitor one of two ways. The logo on every other page returns here, and "Trang chủ" in a designer note means this page (ADR-0033).
_Avoid_: Homepage (meant Products Home before the Finalize UI), landing page, splash (in copy)

**Products Home**:
The page behind "Sản phẩm" in the menu: the merchandised entrance to the catalog, with the hero, occasions, makeup looks, a featured new lens, the quiz, colour and duration tiles, VIVIMOON TV and the returns banner. Every tile opens the product list with one filter on (ADR-0036), and all of its content arrives from the API. It was the storefront's home before Home existed. Distinct from the product list, which is a Listing of every lens.
_Avoid_: Homepage, home (that is Home), shop page

**About**:
Vivimoon's brand page, behind "Về Vivimoon" in the menu and behind Home's "Câu chuyện thương hiệu" panel: the two names mean this one page. It tells who the brand is in five parts (an opening with pictures, three figures, the story, the brand philosophy and what Vivimoon believes). It sells nothing and carries no link of its own. Its text, figures and pictures are content the backend supplies.
_Avoid_: Brand story page, About us, Giới thiệu

**Article**:
One editorial piece behind Products Home's Kiến thức section, with a title, excerpt and body in every supported locale. Unlike UI copy, an Article's translations live with the content in the fixtures rather than in the dictionary — an article is authored as a whole in each language, and a dictionary key per paragraph would not scale. Its body is a list of blocks (paragraph, subheading, picture), never markup, so rendering needs no parser (ADR-0032). Articles reference no Product, which is why `editorial` is its own resource key rather than part of `discovery`, and an Article's page shows no lenses (ADR-0032). Under the text it shows up to three related Articles, which the backend chooses.
_Avoid_: Post, blog entry, news item

**Reading Theme**:
The subject an Article is grouped under — người mới đeo lens, độ êm & thoải mái, lens tự nhiên, makeup look, lens theo dịp, chăm sóc lens. Every Article carries exactly one. It only files Articles: the Knowledge index's chips, the Lead Article's label, the short label on a mobile row (ADR-0032). It leads to no lenses. "Tất cả" is the absence of a Reading Theme filter rather than a member of the set.

Distinct from a Topic by what it files: a Reading Theme groups Articles, a Topic groups Guides. Only the Reading Theme names itself on screen (ADR-0032); the two still keep separate words.

On screen it is **chủ đề đọc** in Vietnamese and **subject** in English, against a Topic's **chủ đề** and **topic**. Saying so here because the rename alone did not settle it: the code split cleanly and the copy did not, and every Vietnamese surface called both taxonomies `chủ đề` until #151. `tests/reading-theme-vocabulary.test.ts` holds both words now.
_Avoid_: Topic (that is the help taxonomy, and the collision is the reason this was renamed), category, tag; in Vietnamese, a bare `chủ đề` — that is a Topic

**Lead Article**:
The Article given the large treatment at the top of the Knowledge index, under the label "NỔI BẬT". Which Article it is comes from the backend; the storefront does not choose it. It is not repeated in the list below it. While a Reading Theme or a search narrows the list there is no Lead Article: it is listed among the matches when it is one.
_Avoid_: Hero article

**Reading Time**:
How long an Article takes to read, counted from its body at the point of display and never stored. It is computed per locale, so the same Article reads slightly longer in Vietnamese, which writes syllables as separate words.
_Avoid_: Read length, duration

**Makeup Look**:
One finished makeup look shown on camera, over the lens worn in it. Makeup Looks sit on the Knowledge index because a shopper judging a lens is judging it on a face, not on a product shot. It is drawn as a VIVIMOON TV clip is: the lens's name and tags in a strip that opens the lens. What differs is where it stands and who picks it, not its card.

A Makeup Look has a picture and may carry a short portrait video that plays inside its card, one card at a time. One with no video shows its picture with no play control: a control that plays nothing misrepresents the content more than a still does.
_Avoid_: Look video, tutorial, VIVIMOON TV (a different band — see below)

**VIVIMOON TV**:
Products Home's video strip, where each card merchandises one Product — its title is the product's name and its tags are the product's attributes. A Makeup Look has the same card, on the Knowledge index. Products Home's other "Makeup look" row is a third thing again: still images that open filtered collections, a browsing entry point rather than video.
_Avoid_: Video carousel, product videos (ambiguous with Makeup Look)

**Color Family**:
A named group of catalog colors used as a way in: Nâu, Đen, Xám and Sặc sỡ. A Color Family is a browsing concept only: it has no field on a Product or Variant, which each still carry one `color`. Its tile on Products Home shows up to three lens pictures and a count, and opens the product list with that family chosen under Màu sắc. The families, their pictures, counts and the filter each applies arrive from the API.
_Avoid_: Color group, swatch group, palette

**Không màu**:
The fifth entry in the Color Family row, and deliberately not a Color Family: it selects the trong suốt Product Line by the _absence_ of color. It shares the row, and the Màu sắc filter (as "Trong suốt"), because a shopper choosing how their eyes should look is equally choosing not to change them.
_Avoid_: Clear family, colorless family (it is a Product Line, not a Color Family)

**Lens Facet**:
One group the Sản phẩm menu offers for browsing the catalog: Màu sắc, Hạn sử dụng, Đường kính (GDIA) or Phụ kiện, in that order. A Lens Facet names the values beneath it and is itself a way in, not a selection: nothing is narrowed until a shopper picks a value under it. Which values a group offers is the backend's (ADR-0034).
_Avoid_: Filter group, menu section, category, attribute

**Site Shell**:
The announcement bar, header and footer drawn around a page. Every page has all three except Home, which has only the footer (ADR-0034).

**Expiry**:
How long a lens lasts before it is replaced — 1 ngày, 1 tháng, 3 tháng, 6 tháng. Expiry is the shopper-facing name for this axis wherever it appears: the Sản Phẩm menu and the collection filter. The catalog field behind it stays `replacement`, which frames the same axis as a replacement cadence because that is what Vivimoon's backend contract calls it (ADR-0017).
_Avoid_: Lifespan, Duration, Replacement schedule, Wear duration (one concept — Expiry is the canonical shopper-facing term; `replacement` is the wire name only)

**Topic**:
One of the six subjects a Guide is filed under: Người mới đeo lens, Chọn lens & độ cận, Đơn hàng & thanh toán, Giao hàng, Đổi trả & bảo hành, Tài khoản & ưu đãi. Every Guide carries exactly one. It files Guides only, and no screen names it: an FAQ Entry carries none, and the Support hub shows every one in one list (ADR-0032).
_Avoid_: Category, help category, support section; `chủ đề đọc` — that is a Reading Theme

**FAQ Entry**:
One question Vivimoon answers: a question, its answer in every supported locale, and nothing that files or ranks it. FAQ Entries are listed on the Support hub, each opening in place, in the order the backend returns them. An answer may carry links to Guides, Articles or elsewhere in the storefront; those links are a field beside the prose, not markup inside it, so an answer still needs no parser.
_Avoid_: FAQ (ambiguous with the page that lists them), Question, Help item

**Guide**:
One step-by-step help document — an optional video, an opening note, numbered steps each with its own illustration, a closing safety note, a Collection of suggested lenses, and a rail of related reading. A Guide is distinguished from an Article by its shape, never by its subject: both may cover lens care, and a Guide's related rail links freely to either. Its layout is fixed rather than assembled from arbitrary sections (ADR-0019), and it carries both a published and an updated date, where an Article carries only the former.
_Avoid_: Tutorial, how-to, help article, instructional article

**Policy**:
One of Vivimoon's eight standing terms, each a page of its own under Hỗ trợ: Đổi trả & bảo hành, Vận chuyển, Thanh toán, Bảo mật thông tin, Thành viên Vivimoon, Điều khoản điều kiện, Chính sách khuyến mãi, Tiếp nhận & xử lý khiếu nại. The Support hub shows the first six; the footer links to the last two. A Policy is a title, an optional picture and a body in the same blocks as an Article. Its text is content the backend supplies; the storefront restates none of its terms elsewhere (ADR-0032).
_Avoid_: Terms page, policy accordion
