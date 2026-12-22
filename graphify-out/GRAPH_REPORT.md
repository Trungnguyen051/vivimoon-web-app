# Graph Report - integration  (2026-12-22)

## Corpus Check
- 800 files · ~3,322,046 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 5042 nodes · 12652 edges · 304 communities (231 shown, 73 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 204 edges (avg confidence: 0.84)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `f066c8e1`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- api/config.ts
- cart.ts
- button.tsx
- tests/auth-popup.tsx
- apiOk
- auth.ts
- cart-line-item.stories.tsx
- dependencies
- Vivimoon M2 — Purchase Core Implementation Plan
- opener.ts
- devDependencies
- Vivimoon — Client Scope Design Spec
- compilerOptions
- components.json
- catalog.ts
- auth-store.ts
- Product domain type
- mobile-nav.tsx
- i18n seam (locale-prefixed routes, getDictionary)
- order-detail-view.test.tsx
- Coolmate.me Feature & Structure Analysis
- addresses-page.stories.tsx
- add-to-cart.stories.tsx
- Locale
- Two-tier component architecture (ui/ vs commerce/)
- Product Detail Page (PDP) structure
- product/[slug]/page.tsx
- common.ts
- empty-titled-pages.test.tsx
- account/mock.ts
- Vivimoon Storefront Baseline Design Spec
- cart-store.ts
- Placeholder/Empty Image Asset
- Cart (CartProvider context+reducer, localStorage persistence)
- Blank Placeholder Image Concept
- AGENTS.md: This is NOT the Next.js you know
- FocalPro Monthly Product Image (Blank Placeholder)
- orders/mock.ts
- Aqua Daily 2 (Placeholder Image)
- Torica Biweekly Product Image (Blank Placeholder)
- hazel-monthly-1.jpg (blank placeholder image)
- fly-to-cart.ts
- Triage
- Hazel Monthly Product Line
- Placeholder/Blank Product Image
- eslint.config.mjs
- source-files.ts
- postcss.config.mjs
- cat-daily.jpg (blank placeholder image)
- Hero 1 Placeholder Image
- Hero 2 Placeholder Image
- Placeholder Image (Solid Light Blue-Gray)
- FocalPro Monthly Product Image 2 (Blank Placeholder)
- Theming seam (CSS custom properties, Tailwind v4 @theme)
- success-view.tsx
- FocalPro Daily 2 (Blank Placeholder Image)
- Mystic Daily Product Image 2 (Blank Placeholder)
- Torica Biweekly Product Image 2 (Blank Placeholder)
- vitest.config.mts
- NoopObserver
- M1 Foundation — progress ledger
- Issue tracker: GitHub
- select.tsx
- Domain Docs
- cn.ts
- catalog/search.ts
- triage-labels.md
- order-detail-page.stories.tsx
- buttonVariants
- route-helpers.ts
- track/page.tsx
- schemas/orders.ts
- contact-channels.ts
- products/page.test.tsx
- Process
- Vivimoon M1 — Foundation Implementation Plan
- products
- scripts
- vi.ts
- cart-line-item.tsx
- pricing/mock.ts
- checkout-view.tsx
- Vivimoon M4 — Discovery Implementation Plan
- line-key.ts
- 0001-proxy-seam-replaces-repository-interface.md
- 0002-server-components-self-fetch-mutable-state.md
- 0003-client-never-computes-money.md
- vouchers-page.stories.tsx
- cn
- shadcn
- products-home.ts
- account-menu.stories.tsx
- product-card.stories.tsx
- shadcn primitives move from Radix to Base UI across the whole of `components/ui`
- to-spec/SKILL.md
- 0017-expiry-is-shopper-facing-replacement-is-the-wire-name.md
- 0004-rx-schema-ships-cyl-axis-before-toric-ui.md
- 0037-the-product-page-shows-what-figma-draws-one-buy-box-serves-four-places.md
- product-list-page.stories.tsx
- 5. Migration Strategy
- 0006-guest-order-tracking-via-emailed-link.md
- 0007-payment-ui-branches-on-intent-shape.md
- listing-url.ts
- product-card.tsx
- 0008-cart-hydration-gate-flag.md
- 0009-session-tokens-signed-and-expiring.md
- newsletter/route.ts
- 1. Overview
- newsletter-signup.tsx
- 3. Architecture — the proxy seam
- collection-filters.tsx
- checkout-form-sections.tsx
- orders-page.stories.tsx
- account-menu.tsx
- forgot-password-step.stories.tsx
- Vivimoon.vn — Live Site Data-Model Audit
- section-carousel.stories.tsx
- voucher-ticket.stories.tsx
- What the frontend expects of the backend
- mega-nav.tsx
- schemas/support.ts
- loyalty/mock.ts
- mobile-nav.stories.tsx
- product-buy-box.stories.tsx
- 0010-product-line-excludes-correction-complexity.md
- tv-carousel.stories.tsx
- Dictionary
- getDictionary
- quick-add.tsx
- products/route.test.ts
- 0013-pages-own-their-width.md
- 0012-unavailable-cart-lines-are-reported-not-dropped.md
- Pages run full-bleed with 40px gutters; `PageContainer` no longer caps at `max-w-7xl`
- .storybook/vitest.setup.ts
- package.json
- Cart Lines carry a Purchase Unit; a lens is priced per single lens
- Guest orders earn Held Points, credited when an account verifies the phone
- rx.ts
- mock/index.ts
- orders-page.test.tsx
- discovery.ts
- Checkout offers QR transfer, cash on delivery and e-wallet; email becomes optional
- An Article's inline products come from its Reading Theme, not from the Article
- cart-page.stories.tsx
- A Guide is a fixed-layout document, and not an Article
- The Support search box filters FAQ Entries; it is not storefront search
- collection/[slug]/page.tsx
- power-box.stories.tsx
- 0014-image-optimization-is-on.md
- catalog/mock.ts
- foundations.stories.tsx
- header.stories.tsx
- wayfinder/SKILL.md
- editorial.ts
- order-card.tsx
- Order lookup is by order code alone, shown inline
- A phone sign-up is not an account until its OTP is verified
- beginner-faq.stories.tsx
- article-page.test.tsx
- product-page.stories.tsx
- change-password.stories.tsx
- address-book.tsx
- badge.tsx
- checkout-form-sections.stories.tsx
- quiz-card.stories.tsx
- guard-bash.mjs
- toast-host.stories.tsx
- fill
- product-page.test.tsx
- deleted-features.test.ts
- Guest orders join the account that verifies their phone
- address-form.stories.tsx
- success-page.stories.tsx
- voucher-popup.stories.tsx
- qr-transfer-view.tsx
- order-card.stories.tsx
- support/page.tsx
- editorial/mock.ts
- quiz-card.tsx
- returns-banner.stories.tsx
- Figma owns the look, the code owns behaviour
- cancel-order-dialog.stories.tsx
- checkout-form.test.tsx
- voucher-card.stories.tsx
- vouchers-view.tsx
- voucher-code-box.stories.tsx
- orders-view.tsx
- tailwindcss
- account-info-page.stories.tsx
- shipping-options.stories.tsx
- @vitest/browser-playwright
- main.ts
- code-step.stories.tsx
- radio-card.stories.tsx
- tier.tsx
- footer.tsx
- articles/page.tsx
- toast-host.test.tsx
- order-item-row.stories.tsx
- checkout-page.stories.tsx
- product-videos.stories.tsx
- Reference
- Sign-in is a pop-up over the page, not a page
- Vivimoon
- context-rules.md
- filter-groups.ts
- Coding standards
- 0028-the-backend-owns-commerce-rules-the-mock-stands-in-for-it.md
- address-book.stories.tsx
- active-filters.stories.tsx
- mega-nav.test.tsx
- The Support hub is the only FAQ, policies are pages, and Article text has blocks
- Sign-in is by phone and password only, and the welcome steps belong to sign-up
- A sticky bar is the only action on cart and checkout; checkout holds no voucher or points control
- An order says which actions it allows, and the voucher wallet is the member's own
- 0029-paths-stay-english-vietnamese-is-the-default-the-language-switch-is-hidden.md
- 0031-search-results-are-their-own-page.md
- 0033-home-is-a-splash-at-home-products-home-is-at-products.md
- 0034-one-site-shell-on-every-page-except-home.md
- 0036-one-product-list-tiles-and-the-quiz-are-filters-on-it.md
- isLocale
- write-stories/SKILL.md
- handlers.ts
- vouchers/mock.ts
- password-input.stories.tsx
- site-shell.stories.tsx
- addresses-view.tsx
- orders/route.test.ts
- plp-card.ts
- gift-box.stories.tsx
- province-ward-select.tsx
- nav-destinations.test.ts
- check-evidence.test.sh
- cart/page.test.tsx
- check-evidence.sh
- suite-lock.test.sh
- products/page.tsx
- 0040-money-is-written-with-the-dong-sign-through-one-formatter.md
- 0041-the-read-may-carry-optional-display-only-fields-a-frame-needs.md
- mock-catalog.md
- preview.tsx
- toast.tsx
- Design violations (colour contrast drawn by Figma), ticket #398
- use-priced-cart.test.ts
- account-info.tsx
- suite-lock.sh
- add-to-cart.test.tsx
- checkout-summary.test.tsx
- makeup-tones.stories.tsx
- order-detail-actions.stories.tsx
- quick-add.stories.tsx
- useSessionStore
- collection-filters.stories.tsx
- shop-by-filter.stories.tsx
- mockServiceWorker.js
- page-transition.test.tsx
- qr-page.stories.tsx
- isTest
- mobile-nav.test.tsx
- cookie.ts
- use-buy-box.ts
- vouchers-page.test.tsx
- hero-carousel.stories.tsx
- cart-line-item.test.tsx
- intent/route.ts
- rx-ranges.ts
- dictionaries.ts
- FILTER_GROUP_IDS
- buyer-photos.stories.tsx
- image-pipeline.test.ts
- received/route.test.ts
- sign-in-addresses.test.ts
- one-resource-per-route.test.ts
- filter-chip.stories.tsx
- playwright
- product-tag.tsx
- raise
- @testing-library/jest-dom
- @types/node
- typescript
- schemas/loyalty.ts
- loyalty/route.test.ts
- footer.stories.tsx
- skeleton.tsx
- label.stories.tsx
- Task 6: ProductRepository interface + mock implementation
- prettier
- shadcn
- @storybook/nextjs-vite
- @types/react
- @vitejs/plugin-react
- checkbox.tsx

## God Nodes (most connected - your core abstractions)
1. `cn()` - 284 edges
2. `getDictionary()` - 232 edges
3. `fill()` - 172 edges
4. `Locale` - 104 edges
5. `Dictionary` - 88 edges
6. `useSessionStore` - 77 edges
7. `apiOk()` - 77 edges
8. `apiRequest()` - 61 edges
9. `apiFail()` - 60 edges
10. `locales` - 60 edges

## Surprising Connections (you probably didn't know these)
- `SuccessView()` --indirect_call--> `card()`  [INFERRED]
  app/[locale]/checkout/success/success-view.tsx → components/commerce/address-book.test.tsx
- `README.md: Vivimoon Next.js project README` --semantically_similar_to--> `Tech stack (Next.js App Router, React 19, TS strict, Tailwind v4, shadcn/ui, embla, RHF+zod, GA4, Vitest)`  [INFERRED] [semantically similar]
  README.md → docs/superpowers/specs/2026-08-16-vivimoon-storefront-baseline-design.md
- `ui()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/account/account-info.test.tsx → lib/i18n/dictionaries.ts
- `shell()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/account/account-shell.test.tsx → lib/i18n/dictionaries.ts
- `renderCheckoutPage()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/checkout/(flow)/checkout-buy-now.test.tsx → lib/i18n/dictionaries.ts

## Import Cycles
- 3-file cycle: `lib/api/resources/account/mock.ts -> lib/api/resources/auth/mock.ts -> lib/api/resources/orders/mock.ts -> lib/api/resources/account/mock.ts`

## Hyperedges (group relationships)
- **Cart feature data flow: reducer, storage, context, hook composing CartProvider** — docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_cartprovider, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_usecart, docs_superpowers_plans_2026_08_16_vivimoon_storefront_baseline_task9_cart_feature [EXTRACTED 1.00]
- **Four swappable architecture seams (data, theming, i18n, analytics) isolating volatility** — docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_productrepository, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_theming_seam, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_i18n_seam, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_analytics_seam [EXTRACTED 1.00]
- **Coolmate apparel patterns re-modeled for Vivimoon contact-lens domain** — docs_research_coolmate_website_analysis_product_card, docs_research_coolmate_website_analysis_pdp, docs_research_coolmate_website_analysis_color_variant_url_pattern, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_productcard, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_variant [INFERRED 0.85]

## Communities (304 total, 73 thin omitted)

### Community 0 - "api/config.ts"
Cohesion: 0.10
Nodes (23): ApiMode, DEPENDS_ON, rawMode(), readMode(), resolveMode(), ResourceName, RESOURCES, saved (+15 more)

### Community 1 - "cart.ts"
Cohesion: 0.07
Nodes (30): bundleTagSchema, cartLineSchema, cartStateSchema, FreeShipping, freeShippingSchema, giftLineSchema, pricedLineSchema, PriceLineInput (+22 more)

### Community 2 - "button.tsx"
Cohesion: 0.08
Nodes (21): buttonTones, disabled, outline, sizes, solid, Disabled, DisabledMobile, LinkAndIcons (+13 more)

### Community 3 - "tests/auth-popup.tsx"
Cohesion: 0.08
Nodes (51): router, router, network(), router, SAVED, toCompleteProfile(), confirmPassword(), newPassword() (+43 more)

### Community 4 - "apiOk"
Cohesion: 0.14
Nodes (35): addressErrorResponse(), DELETE(), PATCH(), GET(), POST(), DELETE(), GET(), POST() (+27 more)

### Community 5 - "auth.ts"
Cohesion: 0.04
Nodes (51): MockUser, users, Auth, findByIdentifier(), identityKey(), LOCK_MS, loginTally, MAX_TRIES (+43 more)

### Community 6 - "cart-line-item.stories.tsx"
Cohesion: 0.08
Nodes (25): AccessoryDesktop, accessoryLine, AccessoryMobile, desktop, dict, gift, LooseGiftDesktop, LooseGiftMobile (+17 more)

### Community 7 - "dependencies"
Cohesion: 0.06
Nodes (35): @base-ui/react, class-variance-authority, clsx, embla-carousel-react, @hookform/resolvers, input-otp, lucide-react, next (+27 more)

### Community 8 - "Vivimoon M2 — Purchase Core Implementation Plan"
Cohesion: 0.11
Nodes (19): File Structure, Global Constraints, M2 Definition of Done, Scope note: why `cyl`/`axis` exist in the schema but not the UI, Task 10: Order placement, Task 11: Guest → member cart merge, Task 12: Buy Now, Task 13: M2 verification (+11 more)

### Community 9 - "opener.ts"
Cohesion: 0.23
Nodes (11): ForgotPasswordOpener(), SignInOpener(), SignUpOpener(), AuthStep, isOpenerStep(), NEXT_PARAM, OPENER_PARAM, OpenerPageProps (+3 more)

### Community 10 - "devDependencies"
Cohesion: 0.06
Nodes (31): eslint, eslint-config-next, jsdom, msw, msw-storybook-addon, devDependencies, eslint, eslint-config-next (+23 more)

### Community 11 - "Vivimoon — Client Scope Design Spec"
Cohesion: 0.11
Nodes (18): 10. Feature Notes, 11. Blocked Items, 12. Testing, 13. Milestones, 14. Files Removed or Changed, 15. Decisions and Open Questions, 2. Feature Scope, 4. API Contract (+10 more)

### Community 12 - "compilerOptions"
Cohesion: 0.07
Nodes (28): dom, dom.iterable, esnext, **/*.mts, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules (+20 more)

### Community 13 - "components.json"
Cohesion: 0.09
Nodes (21): aliases, components, hooks, lib, ui, utils, iconLibrary, menuAccent (+13 more)

### Community 14 - "catalog.ts"
Cohesion: 0.06
Nodes (40): accessoryOptionSchema, collectionSchema, comfortSchema, detailTextSchema, filterGroupSchema, LensSeries, lensSeriesSchema, listingSchema (+32 more)

### Community 15 - "auth-store.ts"
Cohesion: 0.04
Nodes (69): AuthPopup(), AuthPopupFrame(), onOpenChange(), Props, DefaultDesktop, DefaultMobile, defaultState, dict (+61 more)

### Community 16 - "Product domain type"
Cohesion: 0.12
Nodes (18): Planned file structure (app/, lib/, content/, features/cart/, components/, tests/), Global constraints (Node 20+, TS strict, no hardcoded strings, no raw gtag, no data-fetching in ui/commerce components), Vivimoon Storefront Baseline Implementation Plan, Task 1: Scaffold project & tooling, Task 2: Testing setup (Vitest + RTL), Task 3: Utilities (cn, formatPrice), Task 4: Domain types, Collection domain type (+10 more)

### Community 17 - "mobile-nav.tsx"
Cohesion: 0.17
Nodes (18): FacetBrowser(), VALUE_GAP, VALUE_TEXT, accessoriesPath(), MenuValue, menuValueHref(), menuValueId(), SECTION_OF (+10 more)

### Community 18 - "i18n seam (locale-prefixed routes, getDictionary)"
Cohesion: 0.15
Nodes (13): Multi-language/locale switcher (topbar), Utility topbar (Coolmate), getDictionary(locale) function, Rationale for lightweight custom i18n over next-intl, i18n seam (locale-prefixed routes, getDictionary), LocaleSwitcher component, middleware.ts (locale detection/redirect), Tech stack (Next.js App Router, React 19, TS strict, Tailwind v4, shadcn/ui, embla, RHF+zod, GA4, Vitest) (+5 more)

### Community 19 - "order-detail-view.test.tsx"
Cohesion: 0.06
Nodes (40): OrderDetailPage(), OrderHistoryPage(), ADR-0039, withProducts(), back, detailElement(), order(), push (+32 more)

### Community 20 - "Coolmate.me Feature & Structure Analysis"
Cohesion: 0.12
Nodes (16): Screen-reader-only accessible text investment, Announcement bar (Coolmate), Blog / content-marketing hub, Care & Share CSR program, Community Threads (UGC/community hub), Cookie consent banner + preference center, CXP by Coolmate (custom-print sub-brand), Footer (contact, link columns, address, certifications) (+8 more)

### Community 21 - "addresses-page.stories.tsx"
Cohesion: 0.05
Nodes (43): addErrors, AddWithErrorsDesktop, AddWithErrorsMobile, Args, askToDelete(), AtTheLimitDesktop, AtTheLimitMobile, Canvas (+35 more)

### Community 22 - "add-to-cart.stories.tsx"
Cohesion: 0.05
Nodes (39): accessory, AccessoryQuickDesktop, AccessoryQuickMobile, accessoryStory, dict, disabledChips, DisabledChipsPageDesktop, DisabledChipsPageMobile (+31 more)

### Community 23 - "Locale"
Cohesion: 0.06
Nodes (72): VoucherTicketPlacement, Dialog(), DialogContent(), DialogDescription(), DialogHeader(), DialogTitle(), Desktop, meta (+64 more)

### Community 24 - "Two-tier component architecture (ui/ vs commerce/)"
Cohesion: 0.15
Nodes (14): Task 12: Carousels & CategoryGrid, Task 13: Layout chrome (AnnouncementBar, Header, MegaNav, LocaleSwitcher, Footer), Task 14: Home page, Task 15: Collection listing page + filters, CartLineItem component, CategoryGrid component, CollectionCarousel component, Two-tier component architecture (ui/ vs commerce/) (+6 more)

### Community 25 - "Product Detail Page (PDP) structure"
Cohesion: 0.15
Nodes (13): Color variants as distinct URLs (?color=slug) for SEO/deep-linking, CoolClub loyalty program + CoolCash currency, Fabric-technology brand system (cross-cutting taxonomy: CoolDry, CoolSoft, CoolRib, CoolFlex, ZeroMark), Fit-feedback histogram (Tight/True-to-size/Loose) in reviews, Product Detail Page (PDP) structure, Task 16: PDP components (Gallery, VariantSelector, SpecTable, ReviewsList), Task 17: PDP page + Add-to-cart, Task 18: Cart page + line item + order summary (+5 more)

### Community 26 - "product/[slug]/page.tsx"
Cohesion: 0.12
Nodes (26): ADR-0018, renderFaq(), parseTopic(), SupportFaqPage(), ADR-0019, PageContainer(), ADR-0013, Breadcrumb() (+18 more)

### Community 27 - "common.ts"
Cohesion: 0.09
Nodes (15): BASELINE_LINES, RX, ADR-0012, GET(), ADDRESS, LINES, CatchAllNotFound(), pricedCartSchema (+7 more)

### Community 28 - "empty-titled-pages.test.tsx"
Cohesion: 0.09
Nodes (22): { Page, generateMetadata }, { Page, generateMetadata }, { Page, generateMetadata }, { Page, generateMetadata }, ADR-0032, { Page, generateMetadata }, { Page, generateMetadata }, ADR-0032 (+14 more)

### Community 29 - "account/mock.ts"
Cohesion: 0.08
Nodes (11): ADDRESS, jar, jar, addresses, Account, AddressError, addressStore, favoriteStore (+3 more)

### Community 30 - "Vivimoon Storefront Baseline Design Spec"
Cohesion: 0.24
Nodes (11): Gender filter toggle (in-place homepage filtering), Hero banner carousel (7 slides), Homepage structure (hero carousel, promo tiles, category grid), Product card component (hover-swap, swatches, badges, price), Themed collection sections with product carousels, Build sequence (13 high-level steps), Baseline goals (demoable bilingual storefront, clean seams, prop-driven components), Explicit non-goals (Rx upload, loyalty, real payment, real DB, auth, deferred with seams) (+3 more)

### Community 31 - "cart-store.ts"
Cohesion: 0.13
Nodes (27): makeLine(), renderSuccessPage(), seedLastOrder(), cartCount(), cartReducer(), readPersistedLine(), atA, atB (+19 more)

### Community 32 - "Placeholder/Empty Image Asset"
Cohesion: 0.25
Nodes (8): Cat Colored (blank placeholder image), Cat Product Imagery (implied by filename), Placeholder/Empty Image Asset, Breeze Daily 1 (Placeholder Image), Placeholder Product Image, Breeze Daily Product Line, Breeze Daily 2 (Blank Placeholder Image), Mystic Daily Product Image (Placeholder)

### Community 33 - "Cart (CartProvider context+reducer, localStorage persistence)"
Cohesion: 0.33
Nodes (7): Cart page (/cart route), Task 10: shadcn/ui primitives, Task 11: Commerce primitives (PriceTag, RatingStars, ProductCard), Task 9: Cart feature (reducer, storage, context, hook), Cart (CartProvider context+reducer, localStorage persistence), CartProvider, useCart() hook

### Community 34 - "Blank Placeholder Image Concept"
Cohesion: 0.33
Nodes (6): FocalPro Daily Product Image (Placeholder), Ocean Biweekly Product Image 1 (Blank Placeholder), Ocean Biweekly Product, Blank Placeholder Image Concept, Ocean Biweekly Product Image 2 (Blank Placeholder), Ocean Product Line (Biweekly Variant)

### Community 35 - "AGENTS.md: This is NOT the Next.js you know"
Cohesion: 0.40
Nodes (5): Breaking-changes warning for this Next.js version, node_modules/next/dist/server/lib/generate-agent-files.js, node_modules/next/dist/docs/ (Next.js version-specific docs), AGENTS.md: This is NOT the Next.js you know, Project CLAUDE.md (imports AGENTS.md)

### Community 36 - "FocalPro Monthly Product Image (Blank Placeholder)"
Cohesion: 0.40
Nodes (5): FocalPro Monthly Product Image (Blank Placeholder), FocalPro Product (Monthly Plan), Blank Placeholder Image Asset, Torica Monthly Product Photo 2 (blank placeholder), Torica Monthly Product

### Community 37 - "orders/mock.ts"
Cohesion: 0.05
Nodes (42): dict, HOME_ADDRESS, OFFICE_ADDRESS, orders, ADR-0026, mockAccount, asListed(), guestCard (+34 more)

### Community 38 - "Aqua Daily 2 (Placeholder Image)"
Cohesion: 0.50
Nodes (4): Aqua Daily 1 (placeholder image), Aqua Daily 2 (Placeholder Image), Blank Placeholder Graphic, Aqua Daily Product Line

### Community 39 - "Torica Biweekly Product Image (Blank Placeholder)"
Cohesion: 0.50
Nodes (4): Torica Biweekly Product Image (Blank Placeholder), Biweekly Variant/Frequency Concept, Empty/Unrendered Placeholder Asset, Torica Product Line

### Community 40 - "hazel-monthly-1.jpg (blank placeholder image)"
Cohesion: 0.67
Nodes (3): hazel-monthly-1.jpg (blank placeholder image), Hazel Monthly Product (inferred subscription/monthly product line), Placeholder / Blank Image Concept

### Community 41 - "fly-to-cart.ts"
Cohesion: 0.31
Nodes (6): CART_ICON_HANDLE, duration(), flyToCart(), released, TOKENS, token()

### Community 42 - "Triage"
Cohesion: 0.06
Nodes (29): Bad agent brief, Behavioral, not procedural, Complete acceptance criteria, Durability over precision, Examples, Explicit scope boundaries, Good agent brief (bug), Good agent brief (enhancement) (+21 more)

### Community 46 - "source-files.ts"
Cohesion: 0.14
Nodes (13): ADR-0016, CONVERTED, OWN_REDUCED_MOTION, TOKENS, comparWords(), ADR-0037, UNRELATED, isVendored() (+5 more)

### Community 54 - "success-view.tsx"
Cohesion: 0.09
Nodes (26): FavoritesGrid(), LastOrder, SOCIALS, SuccessView(), ADR-0038, AddToCart(), CopyButton(), Copied (+18 more)

### Community 61 - "M1 Foundation — progress ledger"
Cohesion: 0.22
Nodes (8): M1 Foundation — progress ledger, M2 Task 11 — Guest → member cart merge (2026-09-02), M2 Task 12 — Buy Now (2026-09-02), M2 Task 13 — M2 verification (2026-09-02), M2 Task 5 — RxSelector and Rx-aware add-to-cart (2026-08-31), M2 Task 6 — Server-owned pricing and auto-voucher (2026-08-31), M2 Task 7 — Cart page renders server prices (2026-08-31), M4 Task 9 — M4 verification (2026-09-05)

### Community 62 - "Issue tracker: GitHub"
Cohesion: 0.29
Nodes (6): Conventions, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 63 - "select.tsx"
Cohesion: 0.12
Nodes (21): PowerBox(), PowerGrid(), SelectContent(), selectFieldClass, SelectGroup(), SelectItem(), selectItemClass, SelectLabel() (+13 more)

### Community 64 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 65 - "cn.ts"
Cohesion: 0.07
Nodes (29): ADR-0023, PowerChip(), Desktop, meta, Story, PriceTag(), meta, OnSale (+21 more)

### Community 66 - "catalog/search.ts"
Cohesion: 0.29
Nodes (8): popularSearches, CATEGORIES, categoryWords(), foldText(), matchesSearch(), searchText(), suggestedCategories(), lens

### Community 68 - "order-detail-page.stories.tsx"
Cohesion: 0.06
Nodes (33): Args, CancelDesktop, CANCELLED, CancelledDesktop, CancelledMobile, CancelMobile, cancels(), DELIVERED (+25 more)

### Community 69 - "buttonVariants"
Cohesion: 0.14
Nodes (15): LocaleError(), LocaleNotFound(), SupportPage(), RootNotFound(), LeadArticle(), DesktopBody(), CountedTileCard, ShopByFilter() (+7 more)

### Community 70 - "route-helpers.ts"
Cohesion: 0.19
Nodes (17): POST(), jar, Order, POST(), POST(), POST(), POST(), POST() (+9 more)

### Community 71 - "track/page.tsx"
Cohesion: 0.09
Nodes (23): readAccount(), notFound, selfFetch, ADR-0002, metadata, QrTransferPage(), order, redirect (+15 more)

### Community 72 - "schemas/orders.ts"
Cohesion: 0.06
Nodes (43): jar, params(), post(), OrderDetail(), CancelDict, CancelOrderDialog(), cancelRequestOf(), ReceivedDict (+35 more)

### Community 73 - "contact-channels.ts"
Cohesion: 0.18
Nodes (12): renderHub(), ADR-0022, ReturnDialog(), CHANNELS, COMPANY, CONTACT_CHANNELS, ContactChannel, ContactChannelId (+4 more)

### Community 74 - "products/page.test.tsx"
Cohesion: 0.19
Nodes (12): CollectionPage(), ProductsHomePage(), bare(), follow(), imgSrcs(), openHome(), push, srcOf() (+4 more)

### Community 75 - "Process"
Cohesion: 0.15
Nodes (12): 1. Gather context, 2. Explore the codebase (optional), 3. Draft vertical slices, 4. Quiz the user, 5. Publish the tickets to the configured tracker, Acceptance criteria, Blocked by, <NN>: <Ticket title> (+4 more)

### Community 76 - "Vivimoon M1 — Foundation Implementation Plan"
Cohesion: 0.11
Nodes (18): File Structure, Global Constraints, M1 Definition of Done, Task 10: Browser API client, session sync, and the sign-in / sign-up pages, Task 11: Forgot-password OTP flow, Task 12: Account resource and route handlers, Task 13: Account page, route guards, and M1 verification, Task 1: API config and response envelope (+10 more)

### Community 77 - "products"
Cohesion: 0.09
Nodes (22): descriptionFromRead(), DescriptionText, ProductDescription(), Desktop, DesktopNoPicture, meta, Mobile, Story (+14 more)

### Community 78 - "scripts"
Cohesion: 0.14
Nodes (14): scripts, build, build-storybook, dev, lint, start, storybook, test (+6 more)

### Community 79 - "vi.ts"
Cohesion: 0.08
Nodes (25): { Page, generateMetadata }, featured, renderHub(), ADR-0020, GuideFeedback(), mockedApiRequest, labels, MENU_WORDS (+17 more)

### Community 80 - "cart-line-item.tsx"
Cohesion: 0.19
Nodes (19): LensSelects(), ADR-0012, formatLineSummary(), formatPower(), formatPowers(), LineSummary(), power(), SummaryLine (+11 more)

### Community 81 - "pricing/mock.ts"
Cohesion: 0.10
Nodes (21): bestVoucher(), chosenVoucher(), BASELINE_LINES, SINGLE, ADR-0012, ADR-0023, UNDER_FREESHIP_LINES, ADR-0012 (+13 more)

### Community 82 - "checkout-view.tsx"
Cohesion: 0.13
Nodes (18): CheckoutView(), FOCUS_ORDER, focusTarget(), placedOrderPath(), ADR-0012, ADR-0025, ADR-0038, CheckoutFieldName (+10 more)

### Community 83 - "Vivimoon M4 — Discovery Implementation Plan"
Cohesion: 0.13
Nodes (15): File Structure, Global Constraints, M4 Definition of Done, Scope note: the §6/§10 eyeEnlargement conflict, Task 1: Mirrored reviews — source badge, Task 2: Comparison — eye-enlargement banding, schemas, discovery resource, Task 3: Comparison — store, toggle, persistent tray, Task 4: Comparison — matrix Dialog (+7 more)

### Community 84 - "line-key.ts"
Cohesion: 0.17
Nodes (12): makeLine(), freshStore(), makeLine(), rxA, rxB, LineRxInput, RxInput, EYE_FIELDS (+4 more)

### Community 89 - "vouchers-page.stories.tsx"
Cohesion: 0.05
Nodes (38): Args, available, AvailableDesktop, AvailableMobile, box(), Canvas, desktop, dict (+30 more)

### Community 90 - "cn"
Cohesion: 0.05
Nodes (47): ArticleCard, ArticleCards(), CategoryGrid(), CategoryTile, LOOK, SeeLenses(), labels, SwipeRow() (+39 more)

### Community 92 - "products-home.ts"
Cohesion: 0.10
Nodes (17): dict, looks, MakeupLooksDesktop, MakeupLooksMobile, meta, OccasionsDesktop, OccasionsMobile, Story (+9 more)

### Community 93 - "account-menu.stories.tsx"
Cohesion: 0.07
Nodes (25): changePassword(), ChangePasswordDesktop, ChangePasswordMobile, dict, LoadingDesktop, LoadingMobile, meta, MOCK (+17 more)

### Community 94 - "product-card.stories.tsx"
Cohesion: 0.05
Nodes (37): DefaultDesktop, DefaultMobile, dict, dot(), meta, slides, Story, badge (+29 more)

### Community 96 - "to-spec/SKILL.md"
Cohesion: 0.22
Nodes (8): Further Notes, Implementation Decisions, Out of Scope, Problem Statement, Process, Solution, Testing Decisions, User Stories

### Community 99 - "0037-the-product-page-shows-what-figma-draws-one-buy-box-serves-four-places.md"
Cohesion: 0.33
Nodes (3): Eye Enlargement is computed at the point of use, never stored on `ProductSpecs`, Eye enlargement band derives from `graphicDiameter`, not `diameter`, The product page shows what Figma draws, and one buy box serves four places

### Community 100 - "product-list-page.stories.tsx"
Cohesion: 0.06
Nodes (29): at(), chipsOf(), chipsPlay(), ChipsTwoLinesDesktop, ChipsTwoLinesMobile, ColorSectionDesktop, DefaultDesktop, DefaultMobile (+21 more)

### Community 101 - "5. Migration Strategy"
Cohesion: 0.33
Nodes (6): 5. Migration Strategy, Adapting drift, Conformance suite, Cutover order, Per-resource cutover, Runtime validation

### Community 104 - "listing-url.ts"
Cohesion: 0.21
Nodes (20): FilterChipList(), FilterGroupList(), withOptions(), LISTING_SORTS, clearFilters(), clearRx(), edited(), FILTER_KEYS (+12 more)

### Community 106 - "product-card.tsx"
Cohesion: 0.13
Nodes (15): CollectionCarousel(), Desktop, dict, meta, Mobile, related, Story, CardMorphScope() (+7 more)

### Community 109 - "newsletter/route.ts"
Cohesion: 0.25
Nodes (9): POST(), post(), newsletter, mockNewsletter, Newsletter, SubscribeRequest, subscribeRequestSchema, SubscriptionAck (+1 more)

### Community 110 - "1. Overview"
Cohesion: 0.50
Nodes (4): 1. Overview, Baseline non-goals now in scope, Goals, Non-goals

### Community 111 - "newsletter-signup.tsx"
Cohesion: 0.18
Nodes (11): NewsletterSignup(), ADR-0022, Alert(), AlertAction(), AlertDescription(), AlertTitle(), alertVariants, Desktop (+3 more)

### Community 112 - "3. Architecture — the proxy seam"
Cohesion: 0.67
Nodes (3): 3. Architecture — the proxy seam, Configuration, Resource layout

### Community 113 - "collection-filters.tsx"
Cohesion: 0.09
Nodes (29): AddressPowerBox(), CollectionFiltersSheet(), DefaultRxAutoApply(), FILTER_GROUPS, FilterControl, GROUP_LOOK, GroupOptions(), isNoPower() (+21 more)

### Community 114 - "checkout-form-sections.tsx"
Cohesion: 0.06
Nodes (32): ADR-0038, LOOK, PaymentMethodPicker(), desktop, dict, Empty, EmptyMobile, meta (+24 more)

### Community 115 - "orders-page.stories.tsx"
Cohesion: 0.07
Nodes (29): AllDesktop, AllMobile, Args, CancelDesktop, CancelMobile, cancels(), Canvas, cardOf() (+21 more)

### Community 116 - "account-menu.tsx"
Cohesion: 0.05
Nodes (57): AccountShell(), rowList(), AccountShellDict, ProfileCard(), ROW_LOOK, answers(), json(), nav (+49 more)

### Community 117 - "forgot-password-step.stories.tsx"
Cohesion: 0.09
Nodes (19): confirmPassword(), dict, forgotDefault, ForgotPasswordDesktop, ForgotPasswordMobile, harness, meta, MismatchDesktop (+11 more)

### Community 118 - "Vivimoon.vn — Live Site Data-Model Audit"
Cohesion: 0.40
Nodes (4): 1. Site structure, 2. Product detail page — data fields observed, 3. Open question — not acted on, Vivimoon.vn — Live Site Data-Model Audit

### Community 119 - "section-carousel.stories.tsx"
Cohesion: 0.20
Nodes (9): AllFitDesktop, Desktop, dict, dot(), items(), labels, meta, Mobile (+1 more)

### Community 120 - "voucher-ticket.stories.tsx"
Cohesion: 0.04
Nodes (42): cartRow, CartRowDesktop, CartRowMobile, conditionsOpen, ConditionsOpenDesktop, ConditionsOpenMobile, dict, GREYED (+34 more)

### Community 121 - "What the frontend expects of the backend"
Cohesion: 0.11
Nodes (18): About page, Account pages, Cart and checkout, Knowledge and support, Looking an order up, Loyalty Lookup, Open questions for the backend, Placing an order (+10 more)

### Community 122 - "mega-nav.tsx"
Cohesion: 0.18
Nodes (16): currentSection(), MegaNav(), MORE_ROOTS, PANEL_ALIGN, NavigationMenu(), NavigationMenuContent(), NavigationMenuIndicator(), NavigationMenuItem() (+8 more)

### Community 123 - "schemas/support.ts"
Cohesion: 0.09
Nodes (22): post(), COLOURED_FAMILIES, guides, ADR-0019, faqEntries, ADR-0019, guideFeedback, mockSupport (+14 more)

### Community 124 - "loyalty/mock.ts"
Cohesion: 0.07
Nodes (28): ADDRESS, jar, LINES, RX, resetMockAuthState(), ADR-0028, ADR-0030, ADR-0035 (+20 more)

### Community 125 - "mobile-nav.stories.tsx"
Cohesion: 0.17
Nodes (11): AccessoriesOpen, ColourOpen, DiameterOpen, dict, ExpiryOpen, line, meta, Open (+3 more)

### Community 126 - "product-buy-box.stories.tsx"
Cohesion: 0.08
Nodes (23): Host(), GALLERY_PICTURE_HANDLE, LensViewer(), Desktop, dict, meta, Mobile, SEVEN (+15 more)

### Community 128 - "tv-carousel.stories.tsx"
Cohesion: 0.12
Nodes (13): DefaultDesktop, DefaultMobile, dict, dot(), grey, meta, noPlay(), noVideo (+5 more)

### Community 129 - "Dictionary"
Cohesion: 0.06
Nodes (39): CartView(), ADR-0003, ADR-0012, CartSummaryCard(), Desktop, dict, Failed, meta (+31 more)

### Community 130 - "getDictionary"
Cohesion: 0.04
Nodes (59): AddressesPage(), renderCard(), AccountPage(), account, pageAt(), selfFetch, expectHome(), ADR-0033 (+51 more)

### Community 131 - "quick-add.tsx"
Cohesion: 0.12
Nodes (25): OnAdded, AddressBookTrigger(), Desktop, dict, meta, Mobile, Story, addedToast() (+17 more)

### Community 132 - "products/route.test.ts"
Cohesion: 0.39
Nodes (5): GET(), GET(), parseQuery(), parseWith(), productQuerySchema

### Community 136 - ".storybook/vitest.setup.ts"
Cohesion: 0.21
Nodes (10): Frame, FRAME_HEIGHT, FRAME_WIDTHS, isFrame(), viewportOptions, nextFrame(), pageHeight(), resizeAndSettle() (+2 more)

### Community 137 - "package.json"
Cohesion: 0.29
Nodes (6): msw, workerDirectory, name, private, version, .storybook/public

### Community 139 - "Guest orders earn Held Points, credited when an account verifies the phone"
Cohesion: 0.50
Nodes (3): Amendment (December 2026, ADR-0038), Consequences, Guest orders earn Held Points, credited when an account verifies the phone

### Community 140 - "rx.ts"
Cohesion: 0.09
Nodes (24): AXIS_STEPS, DEFAULT_RX_RANGE, defaultRxSchema, defaultSphSchema, lensPowerSchema, LensType, lineRxSchema, purchaseUnitSchema (+16 more)

### Community 141 - "mock/index.ts"
Cohesion: 0.17
Nodes (12): get(), favorites, locations, loyaltyHistory, memberSpend, defaultShippingOptions, shippingOptionLabels, shippingRates (+4 more)

### Community 142 - "orders-page.test.tsx"
Cohesion: 0.14
Nodes (5): dict, jar, nav, routerBack, SINGLE

### Community 143 - "discovery.ts"
Cohesion: 0.09
Nodes (27): quiz, Discovery, mockDiscovery, filterGroupIdSchema, filterOptionSchema, CountedTile, countedTileSchema, featuredLensSchema (+19 more)

### Community 146 - "cart-page.stories.tsx"
Cohesion: 0.08
Nodes (22): accessoryLine, dict, EmptyDesktop, EmptyMobile, GuestWithLinesDesktop, GuestWithLinesMobile, lensLine, LineNoLongerSoldDesktop (+14 more)

### Community 149 - "collection/[slug]/page.tsx"
Cohesion: 0.18
Nodes (12): LISTING_GRID_CLASS, ListingFrame(), ListingSort(), ListingViews(), VIEW_PICTURES, useSetParams(), FilterToggle(), Desktop (+4 more)

### Community 150 - "power-box.stories.tsx"
Cohesion: 0.12
Nodes (14): desktop, dict, EmptyDesktop, EmptyMobile, listOpen, ListOpenDesktop, ListOpenMobile, meta (+6 more)

### Community 152 - "catalog/mock.ts"
Cohesion: 0.06
Nodes (35): currentPage(), open(), push, replace, SearchParams, dict, meta, ScrolledMobile (+27 more)

### Community 153 - "foundations.stories.tsx"
Cohesion: 0.17
Nodes (9): bodies, colors, ColorTokens, EffectStyles, meta, shadows, Story, TextStyles (+1 more)

### Community 154 - "header.stories.tsx"
Cohesion: 0.12
Nodes (17): at(), Desktop, DesktopWithCount, dict, expectPanelFlushUnderHeader(), line, Lookup, meta (+9 more)

### Community 155 - "wayfinder/SKILL.md"
Cohesion: 0.17
Nodes (11): Chart the map, Fog of war, Invocation, Out of scope, Plan, don't do, Refer by name, The Map, The map body (+3 more)

### Community 156 - "editorial.ts"
Cohesion: 0.12
Nodes (17): MakeupLookCard, MakeupLooks(), cards, articles, ADR-0018, makeupLooks, Article, ArticleQuery (+9 more)

### Community 157 - "order-card.tsx"
Cohesion: 0.10
Nodes (28): OrderCard(), line(), lines3, product(), push, RX, useReceived(), cartLineOf() (+20 more)

### Community 160 - "beginner-faq.stories.tsx"
Cohesion: 0.13
Nodes (13): BeginnerFaq(), AnotherQuestionOpened, Desktop, entries, meta, Mobile, Story, CardAccordion() (+5 more)

### Community 161 - "article-page.test.tsx"
Cohesion: 0.14
Nodes (20): counts, listingOf(), renderArticle(), ArticlePage(), parseProductQueryLoose(), ProductQuery, ReadingTheme, readingThemeSchema (+12 more)

### Community 162 - "product-page.stories.tsx"
Cohesion: 0.11
Nodes (22): ProductPage(), renderProduct(), dict, everything(), EverythingDesktop, EverythingMobile, meta, onlyRequired() (+14 more)

### Community 164 - "change-password.stories.tsx"
Cohesion: 0.09
Nodes (29): ChangePasswordControl(), Context, dict, empty(), EmptyDesktop, EmptyMobile, field(), filled() (+21 more)

### Community 165 - "address-book.tsx"
Cohesion: 0.05
Nodes (45): AddressCard(), EMPTY, FIELDS, AddressBookList(), addressLine(), AtTheLimit, AtTheLimitMobile, base (+37 more)

### Community 166 - "badge.tsx"
Cohesion: 0.38
Nodes (5): Badge(), badgeVariants, Desktop, meta, Story

### Community 167 - "checkout-form-sections.stories.tsx"
Cohesion: 0.10
Nodes (16): CheckoutFields, CheckoutFormSections(), desktop, dict, EMPTY, EmptyMobile, errorArgs, FILLED (+8 more)

### Community 168 - "quiz-card.stories.tsx"
Cohesion: 0.11
Nodes (17): dict, GRID_CELL, GridStep1Desktop, GridStep1Mobile, GridStep2Desktop, GridStep2Mobile, GridStep3Desktop, GridStep3Mobile (+9 more)

### Community 169 - "guard-bash.mjs"
Cohesion: 0.26
Nodes (10): checkGit(), checkRm(), denial(), GIT(), PREFIXES, resolveDir(), segments(), SHELLS (+2 more)

### Community 170 - "toast-host.stories.tsx"
Cohesion: 0.10
Nodes (20): dict, FadeIn, FailureDesktop, FailureMobile, meta, Mock, NoHeaderDesktop, NoHeaderMobile (+12 more)

### Community 171 - "fill"
Cohesion: 0.08
Nodes (39): AddressesView(), setDefault(), useSaveCode(), save(), AddressBookContent(), CancelForm(), submit(), FreeshipProgress() (+31 more)

### Community 172 - "product-page.test.tsx"
Cohesion: 0.11
Nodes (18): daily, described, push, sixMonth, ADR-0037, withEverything, ProductPageRecentlyViewed(), RecentlyViewed() (+10 more)

### Community 173 - "deleted-features.test.ts"
Cohesion: 0.29
Nodes (6): DELETED_NAMES, DELETED_PAGES, DELETED_ROUTES, namesIn(), ADR-0037, ADR-0039

### Community 175 - "address-form.stories.tsx"
Cohesion: 0.11
Nodes (14): Add, AddMobile, desktop, dict, Edit, EditMobile, EMPTY, FILLED (+6 more)

### Community 176 - "success-page.stories.tsx"
Cohesion: 0.12
Nodes (13): CARD, dict, PaymentOrder, baseOrder, dict, guest, GuestDesktop, member (+5 more)

### Community 177 - "voucher-popup.stories.tsx"
Cohesion: 0.22
Nodes (8): dict, GuestMobile, LISTED, MemberMobile, meta, shared, Story, cartVoucher

### Community 178 - "qr-transfer-view.tsx"
Cohesion: 0.05
Nodes (39): AccountLayout(), ACCOUNT_DIR, ADDRESSES, MEMBER, nav, Page, renderAccount(), selfFetch (+31 more)

### Community 179 - "order-card.stories.tsx"
Cohesion: 0.10
Nodes (19): Args, CancelDesktop, CancelledDesktop, CancelMobile, cancels(), DeliveredDesktop, DeliveredMobile, desktop (+11 more)

### Community 180 - "support/page.tsx"
Cohesion: 0.16
Nodes (15): FaqAccordion(), FaqAnswer, entries, PolicyId, TOPIC_ICONS, SearchForm(), ADR-0020, Accordion() (+7 more)

### Community 181 - "editorial/mock.ts"
Cohesion: 0.19
Nodes (13): Editorial, mockEditorial, searchable(), FaqEntry, FaqQuery, filterFaqEntries(), searchable(), entries (+5 more)

### Community 182 - "quiz-card.tsx"
Cohesion: 0.18
Nodes (12): PagePowerBox(), BACK_CARDS, ListingQuizCard(), Look, markQuizDone(), answer(), quizDone, ADR-0036 (+4 more)

### Community 183 - "returns-banner.stories.tsx"
Cohesion: 0.25
Nodes (7): DefaultDesktop, DefaultMobile, meta, PageDesktop, PageMobile, Story, returnsBanner

### Community 185 - "cancel-order-dialog.stories.tsx"
Cohesion: 0.14
Nodes (17): desktop, dict, firstReason(), FirstReasonDesktop, FirstReasonMobile, meta, mobile, noteRequired() (+9 more)

### Community 186 - "checkout-form.test.tsx"
Cohesion: 0.07
Nodes (26): dict, jar, fillRequiredFields(), ORDER_RESPONSE, renderCheckoutPage(), api(), dict, json() (+18 more)

### Community 187 - "voucher-card.stories.tsx"
Cohesion: 0.12
Nodes (15): dict, guest, GuestDesktop, GuestMobile, member, MemberDesktop, MemberMobile, meta (+7 more)

### Community 188 - "vouchers-view.tsx"
Cohesion: 0.10
Nodes (23): ADR-0039, VoucherWalletPage(), ADR-0038, useUseVoucher(), VouchersView(), VouchersViewProps, Desktop, meta (+15 more)

### Community 189 - "voucher-code-box.stories.tsx"
Cohesion: 0.11
Nodes (13): DefaultDesktop, DefaultMobile, meta, refused, RefusedDesktop, RefusedMobile, Story, typing (+5 more)

### Community 190 - "orders-view.tsx"
Cohesion: 0.16
Nodes (17): OrderCardDict, orderCardDict(), OrdersView(), OrdersViewProps, ScrollAwayRow(), Pagination(), PaginationContent(), PaginationEllipsis() (+9 more)

### Community 192 - "account-info-page.stories.tsx"
Cohesion: 0.13
Nodes (17): ACCOUNTS, BirthdayInFutureDesktop, BirthdayLockedDesktop, BirthdayLockedMobile, dict, EditingWithErrorDesktop, EditingWithErrorMobile, meta (+9 more)

### Community 194 - "shipping-options.stories.tsx"
Cohesion: 0.08
Nodes (21): ShippingOptions(), desktop, dict, Empty, EmptyMobile, meta, mobile, Picked (+13 more)

### Community 198 - "code-step.stories.tsx"
Cohesion: 0.07
Nodes (26): activeBox(), DefaultDesktop, DefaultMobile, defaultState, dict, editing, EditingDesktop, EditingMobile (+18 more)

### Community 199 - "radio-card.stories.tsx"
Cohesion: 0.14
Nodes (12): RadioCard(), meta, Mobile, Off, On, OnMobile, Story, WithMark (+4 more)

### Community 200 - "tier.tsx"
Cohesion: 0.18
Nodes (11): Badges, meta, names, Story, Tags, tagIcon, tagLook, TierBadge() (+3 more)

### Community 201 - "footer.tsx"
Cohesion: 0.20
Nodes (10): CONTACT, Footer(), footerLinks(), SOCIAL, ADR-0032, Logo(), ADR-0014, contactEmail() (+2 more)

### Community 202 - "articles/page.tsx"
Cohesion: 0.11
Nodes (25): push, renderIndex(), ArticlesPage(), readSort(), readTheme(), renderGuide(), GuidePage(), ReadingThemeChip (+17 more)

### Community 203 - "toast-host.test.tsx"
Cohesion: 0.32
Nodes (5): toastRole, toastTones, messages(), region(), stack()

### Community 204 - "order-item-row.stories.tsx"
Cohesion: 0.10
Nodes (22): CheckoutOrderLines(), OrderLinesPriced, CartGiftRow(), LineDict, OrderItemRow(), OrderLineDict, Accessory, accessoryLine (+14 more)

### Community 205 - "checkout-page.stories.tsx"
Cohesion: 0.10
Nodes (18): CheckoutPage(), ADR-0002, shipping, dict, GuestPicksOptionsDesktop, GuestPicksOptionsMobile, GuestWithLinesDesktop, GuestWithLinesMobile (+10 more)

### Community 206 - "product-videos.stories.tsx"
Cohesion: 0.14
Nodes (13): Desktop, dict, dot(), lensLine, meta, Mobile, playFirst(), PlayingDesktop (+5 more)

### Community 207 - "Reference"
Cohesion: 0.40
Nodes (4): Files, Implementation vs Review, Reference, Steps

### Community 210 - "context-rules.md"
Cohesion: 0.25
Nodes (5): Implementer brief, Using less, Your own ports, Steps, Keep context small (every build, fix, plan and review session)

### Community 211 - "filter-groups.ts"
Cohesion: 0.19
Nodes (11): listedOptions(), MockFilterGroup, MockFilterOption, money(), optionsOf(), priceRange(), range(), same() (+3 more)

### Community 212 - "Coding standards"
Cohesion: 0.18
Nodes (10): Coding standards, Copy and i18n, Data and seams, Derived values, Money and cart, Stories, Testing, TypeScript and schemas (+2 more)

### Community 214 - "address-book.stories.tsx"
Cohesion: 0.14
Nodes (14): AddressBook(), AddDesktop, desktop, dict, EditDesktop, EditMobile, editShown(), ListDesktop (+6 more)

### Community 215 - "active-filters.stories.tsx"
Cohesion: 0.17
Nodes (9): chipName, dict, meta, ONE_LINE, OneLineDesktop, Story, TWO_LINES, TwoLinesDesktop (+1 more)

### Community 218 - "mega-nav.test.tsx"
Cohesion: 0.29
Nodes (4): follow(), NAV, openProducts(), pathname

### Community 223 - "An order says which actions it allows, and the voucher wallet is the member's own"
Cohesion: 0.50
Nodes (3): Amendment (spec #425, owner, 21 Dec), An order says which actions it allows, and the voucher wallet is the member's own, Consequences

### Community 229 - "isLocale"
Cohesion: 0.13
Nodes (17): AboutPage(), FavoritesPage(), AccountIndexPage(), CartPage(), metadata, readOrder(), SuccessPage(), order (+9 more)

### Community 231 - "write-stories/SKILL.md"
Cohesion: 0.40
Nodes (3): Project note: where page data comes from, Project note: writing and baselining, Storybook answers the browser's requests with MSW, from the house mocks

### Community 232 - "handlers.ts"
Cohesion: 0.07
Nodes (29): actionRequestSchema, GET(), ADR-0022, GET(), ADR-0022, ADR-0022, ADR-0006, locked() (+21 more)

### Community 233 - "vouchers/mock.ts"
Cohesion: 0.12
Nodes (23): jar, read(), wallet(), saveableVouchers, SAVED_DAYS, vouchers, walletExtras(), walletTerms (+15 more)

### Community 234 - "password-input.stories.tsx"
Cohesion: 0.07
Nodes (24): dict, FeaturedDesktop, FeaturedMobile, hero, HeroDesktop, HeroMobile, meta, SelectsSlide (+16 more)

### Community 235 - "site-shell.stories.tsx"
Cohesion: 0.12
Nodes (13): SiteShell(), Desktop, DesktopInSection, dict, home, HomeDesktop, HomeMobile, inSection (+5 more)

### Community 236 - "addresses-view.tsx"
Cohesion: 0.09
Nodes (26): AddressesViewProps, Editing, AddressBookForm(), remove(), run(), save(), AccountEmptyState(), AccountStickyBar() (+18 more)

### Community 237 - "orders/route.test.ts"
Cohesion: 0.15
Nodes (10): ADDRESS, BASELINE_LINES, get(), jar, Listed, read(), RX, ADR-0012 (+2 more)

### Community 238 - "plp-card.ts"
Cohesion: 0.24
Nodes (11): LensLine, lensLineOf(), Listing, buyBoxSpecLine(), CARD_VIEWS, DEFAULT_CARD_VIEW, lineLabel(), mm() (+3 more)

### Community 239 - "gift-box.stories.tsx"
Cohesion: 0.33
Nodes (5): GiftBox(), Desktop, meta, Mobile, Story

### Community 240 - "province-ward-select.tsx"
Cohesion: 0.12
Nodes (15): AddressFieldName, AddressFields, AddressForm(), names(), ProvinceWardSelect(), ProvinceWardSelectProps, dict, Empty (+7 more)

### Community 241 - "nav-destinations.test.ts"
Cohesion: 0.25
Nodes (12): menuGroupHref(), getNavItems(), NavItem, NavLink, expectBacked(), footerHrefs(), hrefsFor(), hrefsOf() (+4 more)

### Community 242 - "check-evidence.test.sh"
Cohesion: 0.50
Nodes (4): BASE, expect(), check-evidence.test.sh script, TICKET_BODY_FILE

### Community 243 - "cart/page.test.tsx"
Cohesion: 0.19
Nodes (12): AQUA_AND_HAZEL(), lens(), makeLine(), mockedApiRequest, push, realPricing(), renderCartPage(), renderWithStaleLine() (+4 more)

### Community 246 - "products/page.tsx"
Cohesion: 0.11
Nodes (20): BuyerPhotos(), CarouselDots(), TONES, FeaturedLensCarousel(), FeaturedSlide, CarouselLabels, HeroCarousel(), HeroSlideCard (+12 more)

### Community 250 - "preview.tsx"
Cohesion: 0.22
Nodes (8): mightyWings, utmAvo, metadata, CartHydrator(), resetMockAddressesState(), resetMockVouchersState(), handlers, preview

### Community 251 - "toast.tsx"
Cohesion: 0.12
Nodes (19): createToastManager, Desktop, meta, Mobile, Sheet(), Story, Toast(), ToastClose() (+11 more)

### Community 252 - "Design violations (colour contrast drawn by Figma), ticket #398"
Cohesion: 0.17
Nodes (11): D10. Red refusal text on the cream code box (the voucher wallet on a phone), D1. Gold text and icons on a light surface, D2. White text on gold fills (buttons, badges, tabs), D3. Grey `neutral-3` text (placeholders, dates, helper lines), D4. Blue link text ("Điều kiện", text links), D5. Red text on the pink tag (discount chips such as "-28%"), D6. Light-gold text on the dark-gold panel (product page specs row), D7. White outline button shown on a light sheet (UI kit Buttons frame) (+3 more)

### Community 253 - "use-priced-cart.test.ts"
Cohesion: 0.24
Nodes (7): mockedApiRequest, toPricingFields(), usePricedCart(), UsePricedCartOptions, UsePricedCartResult, SessionStatus, PricedCart

### Community 254 - "account-info.tsx"
Cohesion: 0.10
Nodes (24): AccountInfo(), cancel(), save(), changesOf(), checkForm(), FieldErrors, FormValues, Gender (+16 more)

### Community 257 - "add-to-cart.test.tsx"
Cohesion: 0.20
Nodes (6): chip(), dict, grid(), picked(), POWERS, push

### Community 258 - "checkout-summary.test.tsx"
Cohesion: 0.18
Nodes (8): accessoryLine, dict, Handler, json(), ORDER, PRICED, quote(), stub()

### Community 259 - "makeup-tones.stories.tsx"
Cohesion: 0.25
Nodes (7): Desktop, dict, dot(), meta, Mobile, Story, tones

### Community 260 - "order-detail-actions.stories.tsx"
Cohesion: 0.18
Nodes (10): BackLink, BuyAgainOnlyDesktop, DeliveredDesktop, DeliveredMobile, dict, meta, PackingDesktop, ReturnPopup (+2 more)

### Community 261 - "quick-add.stories.tsx"
Cohesion: 0.18
Nodes (9): QuickAdd(), DesktopPair, DesktopSingle, dict, meta, MobilePair, MobileSingle, PlayContext (+1 more)

### Community 262 - "useSessionStore"
Cohesion: 0.09
Nodes (30): AccountSignIn(), selfFetch, cancelOrder(), FavoriteButton(), toggle(), mockedApiRequest, Header(), nav (+22 more)

### Community 263 - "collection-filters.stories.tsx"
Cohesion: 0.17
Nodes (8): CollectionFilters(), dict, EmptyDesktop, meta, PICKS, ScrolledDesktop, Story, WithPicksDesktop

### Community 264 - "shop-by-filter.stories.tsx"
Cohesion: 0.18
Nodes (10): base, cards(), count(), DefaultDesktop, DefaultMobile, dict, meta, Story (+2 more)

### Community 265 - "mockServiceWorker.js"
Cohesion: 0.36
Nodes (8): activeClientIds, getResponse(), handleRequest(), IS_MOCKED_RESPONSE, resolveMainClient(), respondWithMock(), sendToClient(), serializeRequest()

### Community 266 - "page-transition.test.tsx"
Cohesion: 0.33
Nodes (8): containsJsx(), isWrapped(), moduleFile(), ownReturns(), pages, parse(), renderers(), unwrap()

### Community 267 - "qr-page.stories.tsx"
Cohesion: 0.17
Nodes (10): CancelConfirmDesktop, dict, ExpiredDesktop, lines, meta, PendingDesktop, PendingMobile, PendingMobileExpanded (+2 more)

### Community 268 - "isTest"
Cohesion: 0.23
Nodes (8): components(), NO_STORIES, ROUTES, ADR-0035, isStory(), isTest(), PRODUCTS, SHELL

### Community 269 - "mobile-nav.test.tsx"
Cohesion: 0.40
Nodes (3): nav, openDrawer(), openProducts()

### Community 270 - "cookie.ts"
Cohesion: 0.07
Nodes (18): jar, patch(), BASELINE_LINES, jar, SINGLE, ADR-0023, jar, ADDRESS (+10 more)

### Community 271 - "use-buy-box.ts"
Cohesion: 0.22
Nodes (8): lineRx(), startingPowers, powers, LinePowers, ADR-0037, ListingAnswer, LensPower, LineRx

### Community 272 - "vouchers-page.test.tsx"
Cohesion: 0.20
Nodes (3): dict, jar, nav

### Community 273 - "hero-carousel.stories.tsx"
Cohesion: 0.13
Nodes (12): base, DefaultDesktop, DefaultMobile, dict, meta, Story, heroSlides, DefaultDesktop (+4 more)

### Community 274 - "cart-line-item.test.tsx"
Cohesion: 0.22
Nodes (7): CartLineItem(), dict, line, lineWithRx, rx, lineTitle(), vi

### Community 275 - "intent/route.ts"
Cohesion: 0.20
Nodes (7): payments, mockPayments, PaymentError, Payments, ADR-0025, PaymentIntent, PaymentIntentRequest

### Community 276 - "rx-ranges.ts"
Cohesion: 0.33
Nodes (7): AddBand, addBands, axisSteps(), cylValues, hundredths(), RX_RANGES, sphSteps()

### Community 277 - "dictionaries.ts"
Cohesion: 0.12
Nodes (13): SignInBanner(), Desktop, dict, meta, Mobile, Story, AnnouncementBar(), Desktop (+5 more)

### Community 278 - "FILTER_GROUP_IDS"
Cohesion: 0.43
Nodes (6): collectionListId(), known(), idFor(), FILTER_GROUP_IDS, FilterGroup, splitSet()

### Community 279 - "buyer-photos.stories.tsx"
Cohesion: 0.29
Nodes (6): Desktop, dict, dot(), meta, Mobile, Story

### Community 281 - "received/route.test.ts"
Cohesion: 0.50
Nodes (3): jar, params(), post()

### Community 282 - "sign-in-addresses.test.ts"
Cohesion: 0.40
Nodes (4): OPENER_STEPS, ADDRESS, ALLOWED, ADR-0030

### Community 284 - "filter-chip.stories.tsx"
Cohesion: 0.33
Nodes (5): FilterChip(), Desktop, meta, Mobile, Story

### Community 286 - "product-tag.tsx"
Cohesion: 0.38
Nodes (5): ProductTag(), productTagVariants, meta, Story, Tags

### Community 287 - "raise"
Cohesion: 0.52
Nodes (7): boxes(), noHeader(), raise(), scrolled(), showing(), stacked(), underHeader()

### Community 291 - "schemas/loyalty.ts"
Cohesion: 0.29
Nodes (6): loyaltyBalanceSchema, loyaltyEntrySchema, loyaltyMemberSchema, tierSchema, ADR-0028, ADR-0041

### Community 294 - "footer.stories.tsx"
Cohesion: 0.33
Nodes (5): Desktop, Frame(), meta, Mobile, Story

### Community 295 - "skeleton.tsx"
Cohesion: 0.40
Nodes (4): Skeleton(), Desktop, meta, Story

### Community 296 - "label.stories.tsx"
Cohesion: 0.40
Nodes (4): Desktop, meta, Mobile, Story

### Community 297 - "Task 6: ProductRepository interface + mock implementation"
Cohesion: 0.25
Nodes (8): Task 5: Mock content, Task 6: ProductRepository interface + mock implementation, Task 7: i18n seam (config, dictionaries, middleware), Task 8: Analytics seam (GA4), Analytics seam (GA4 via typed track() wrapper), GA4 ecommerce events (view_item_list, select_item, view_item, add_to_cart, remove_from_cart, view_cart, begin_checkout, purchase), @next/third-parties GoogleAnalytics component, track(event) function (gtag wrapper, no-op if unconfigured)

### Community 304 - "checkbox.tsx"
Cohesion: 0.40
Nodes (4): Checkbox(), Desktop, meta, Story

## Ambiguous Edges - Review These
- `Cat Product Imagery (implied by filename)` → `Cat Colored (blank placeholder image)`  [AMBIGUOUS]
  public/images/cat-colored.jpg · relation: conceptually_related_to
- `Placeholder/Empty Image Asset` → `Mystic Daily Product Image (Placeholder)`  [AMBIGUOUS]
  public/images/products/mystic-daily-1.jpg · relation: semantically_similar_to
- `Placeholder Product Image` → `Breeze Daily 1 (Placeholder Image)`  [AMBIGUOUS]
  public/images/products/breeze-daily-1.jpg · relation: conceptually_related_to
- `Ocean Biweekly Product` → `Ocean Biweekly Product Image 1 (Blank Placeholder)`  [AMBIGUOUS]
  public/images/products/ocean-biweekly-1.jpg · relation: conceptually_related_to
- `Blank Placeholder Image Concept` → `FocalPro Daily Product Image (Placeholder)`  [AMBIGUOUS]
  public/images/products/focalpro-daily-1.jpg · relation: conceptually_related_to
- `Empty/Unrendered Placeholder Asset` → `Torica Biweekly Product Image (Blank Placeholder)`  [AMBIGUOUS]
  public/images/products/torica-biweekly-1.jpg · relation: conceptually_related_to
- `Placeholder / Blank Image Concept` → `hazel-monthly-1.jpg (blank placeholder image)`  [AMBIGUOUS]
  public/images/products/hazel-monthly-1.jpg · relation: conceptually_related_to
- `Hazel Monthly Product Line` → `Hazel Monthly Product Photo 2 (Blank/Placeholder)`  [AMBIGUOUS]
  public/images/products/hazel-monthly-2.jpg · relation: conceptually_related_to
- `Placeholder/Blank Product Image` → `Torica Monthly Product Image (Blank Placeholder)`  [AMBIGUOUS]
  public/images/products/torica-monthly-1.jpg · relation: conceptually_related_to
- `Placeholder/Empty Image Content` → `cat-daily.jpg (blank placeholder image)`  [AMBIGUOUS]
  public/images/cat-daily.jpg · relation: conceptually_related_to

## Knowledge Gaps
- **2276 isolated node(s):** `PREFIXES`, `SHELLS`, `TICKET_BODY_FILE`, `BASE`, `npx` (+2271 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **73 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **What is the exact relationship between `Cat Product Imagery (implied by filename)` and `Cat Colored (blank placeholder image)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Placeholder/Empty Image Asset` and `Mystic Daily Product Image (Placeholder)`?**
  _Edge tagged AMBIGUOUS (relation: semantically_similar_to) - confidence is low._
- **What is the exact relationship between `Placeholder Product Image` and `Breeze Daily 1 (Placeholder Image)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Ocean Biweekly Product` and `Ocean Biweekly Product Image 1 (Blank Placeholder)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Blank Placeholder Image Concept` and `FocalPro Daily Product Image (Placeholder)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Empty/Unrendered Placeholder Asset` and `Torica Biweekly Product Image (Blank Placeholder)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._
- **What is the exact relationship between `Placeholder / Blank Image Concept` and `hazel-monthly-1.jpg (blank placeholder image)`?**
  _Edge tagged AMBIGUOUS (relation: conceptually_related_to) - confidence is low._