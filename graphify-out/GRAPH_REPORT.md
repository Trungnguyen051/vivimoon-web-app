# Graph Report - vivimoon-web-app  (2026-12-16)

## Corpus Check
- 621 files · ~371,146 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 3050 nodes · 8082 edges · 221 communities (158 shown, 63 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 77 edges (avg confidence: 0.82)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `fb16acee`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- common.ts
- cart.ts
- addresses-manager.tsx
- apiOk
- apiFail
- auth.ts
- hub.test.tsx
- dependencies
- Vivimoon M2 — Purchase Core Implementation Plan
- AccountInfo
- devDependencies
- Vivimoon — Client Scope Design Spec
- compilerOptions
- components.json
- catalog.ts
- quick-add.tsx
- Product domain type
- orders/mock.test.ts
- i18n seam (locale-prefixed routes, getDictionary)
- support/page.tsx
- Coolmate.me Feature & Structure Analysis
- format.ts
- articles/[slug]/page.tsx
- checkout.ts
- Two-tier component architecture (ui/ vs commerce/)
- Product Detail Page (PDP) structure
- product/[slug]/page.tsx
- nav-destinations.test.ts
- editorial.ts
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
- order-summary.tsx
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
- cat-best.jpg (blank placeholder image)
- FocalPro Daily 2 (Blank Placeholder Image)
- Mystic Daily Product Image 2 (Blank Placeholder)
- Torica Biweekly Product Image 2 (Blank Placeholder)
- vitest.config.mts
- NoopObserver
- M1 Foundation — progress ledger
- Issue tracker: GitHub
- schemas/orders.ts
- Domain Docs
- lineKey
- search-box.test.tsx
- triage-labels.md
- bundle-offer.test.tsx
- cn
- quiz-card.tsx
- qr-transfer-view.tsx
- dictionaries.ts
- schemas/support.ts
- spec-table.tsx
- Process
- Vivimoon M1 — Foundation Implementation Plan
- cart-line-item.tsx
- scripts
- vi.ts
- editorial/mock.ts
- add-to-cart.tsx
- cart/page.test.tsx
- Vivimoon M4 — Discovery Implementation Plan
- articles/page.tsx
- 0001-proxy-seam-replaces-repository-interface.md
- 0002-server-components-self-fetch-mutable-state.md
- 0003-client-never-computes-money.md
- orders/route.test.ts
- cn.ts
- shadcn
- mega-nav.tsx
- aspect-ratio.stories.tsx
- quiz-scoring.ts
- 0016-ui-primitives-move-to-base-ui.md
- to-spec/SKILL.md
- 0017-expiry-is-shopper-facing-replacement-is-the-wire-name.md
- 0004-rx-schema-ships-cyl-axis-before-toric-ui.md
- 0005-eye-enlargement-computed-not-stored.md
- collection/[slug]/page.tsx
- 5. Migration Strategy
- 0006-guest-order-tracking-via-emailed-link.md
- 0007-payment-ui-branches-on-intent-shape.md
- collection-filters.tsx
- 0008-cart-hydration-gate-flag.md
- 0009-session-tokens-signed-and-expiring.md
- newsletter/route.ts
- 1. Overview
- order-history-card.test.tsx
- 3. Architecture — the proxy seam
- lens-facets.ts
- checkout-guest-member.test.tsx
- payments.ts
- tier.stories.tsx
- sign-up.test.tsx
- Vivimoon.vn — Live Site Data-Model Audit
- review-media-field.tsx
- reviews-list.tsx
- What the frontend expects of the backend
- account-shell.tsx
- filter-chip.stories.tsx
- loyalty/mock.ts
- alert.tsx
- lens-viewer.tsx
- 0010-product-line-excludes-correction-complexity.md
- 0011-eye-enlargement-derives-from-graphic-diameter.md
- Locale
- api/config.ts
- sheet.tsx
- media/route.test.ts
- 0013-pages-own-their-width.md
- 0012-unavailable-cart-lines-are-reported-not-dropped.md
- Pages run full-bleed with 40px gutters; `PageContainer` no longer caps at `max-w-7xl`
- compare-store.ts
- package.json
- Cart Lines carry a Purchase Unit; a lens is priced per single lens
- Guest orders earn Held Points, credited when an account verifies the phone
- rx.ts
- mock/index.ts
- discovery.ts
- readSessionUserId
- Checkout offers QR transfer, cash on delivery and e-wallet; email becomes optional
- An Article's inline products come from its Reading Theme, not from the Article
- A Guide is a fixed-layout document, and not an Article
- The Support search box filters FAQ Entries; it is not storefront search
- heart.tsx
- @types/react
- 0014-image-optimization-is-on.md
- catalog/mock.ts
- foundations.stories.tsx
- app/layout.tsx
- wayfinder/SKILL.md
- eslint-config-next
- success-view.tsx
- Order lookup is by order code alone, shown inline
- A phone sign-up is not an account until its OTP is verified
- pricing/mock.ts
- guide.test.tsx
- checkout-view.tsx
- review-form.test.tsx
- success/page.tsx
- review-source-badge.tsx
- orders-loyalty-award.test.ts
- helpful/route.test.ts
- track/page.tsx
- toast.stories.tsx
- fill
- sign-in.test.tsx
- use-comparison.test.ts
- Guest orders join the account that verifies their phone
- cancel/route.test.ts
- price/route.ts
- vouchers/mock.ts
- cookie.ts
- tabs.stories.tsx
- power-chip.tsx
- filter-toggle.tsx
- AddressesManager
- ForgotPasswordForm
- Figma owns the look, the code owns behaviour
- quantity-stepper.stories.tsx
- label.stories.tsx
- spend-tiers.ts
- price/route.test.ts
- @storybook/addon-vitest
- @storybook/nextjs-vite
- tailwindcss
- @testing-library/jest-dom
- reviews-list.test.tsx
- typescript
- @vitest/browser-playwright
- main.ts
- .storybook/vitest.setup.ts
- otp-box.tsx
- radio.tsx
- product-tag.tsx
- mini-cart.tsx
- Task 18: Cart page + line item + order summary
- skeleton.tsx
- cart-view.tsx
- write-review-button.test.tsx
- image-pipeline.test.ts
- Reference
- newsletter-signup.test.tsx
- Vivimoon
- implement-spec/SKILL.md
- @vitest/browser
- Coding standards
- 0028-the-backend-owns-commerce-rules-the-mock-stands-in-for-it.md
- button.tsx
- list-id.ts
- OtpStage
- client.ts
- Review
- AddressForm

## God Nodes (most connected - your core abstractions)
1. `cn()` - 253 edges
2. `getDictionary()` - 108 edges
3. `fill()` - 105 edges
4. `apiOk()` - 90 edges
5. `Locale` - 77 edges
6. `Dictionary` - 77 edges
7. `apiFail()` - 75 edges
8. `readSessionUserId()` - 62 edges
9. `isLocale()` - 60 edges
10. `apiRequest()` - 51 edges

## Surprising Connections (you probably didn't know these)
- `README.md: Vivimoon Next.js project README` --semantically_similar_to--> `Tech stack (Next.js App Router, React 19, TS strict, Tailwind v4, shadcn/ui, embla, RHF+zod, GA4, Vitest)`  [INFERRED] [semantically similar]
  README.md → docs/superpowers/specs/2026-08-16-vivimoon-storefront-baseline-design.md
- `renderCheckoutPage()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/checkout/(flow)/checkout-buy-now.test.tsx → lib/i18n/dictionaries.ts
- `renderCheckoutPage()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/checkout/(flow)/checkout-guest-member.test.tsx → lib/i18n/dictionaries.ts
- `GET()` --calls--> `apiOk()`  [EXTRACTED]
  app/api/collections/route.ts → lib/api/response.ts
- `Chip()` --calls--> `cn()`  [EXTRACTED]
  components/commerce/collection-filters.tsx → lib/utils/cn.ts

## Import Cycles
- 3-file cycle: `lib/api/resources/account/mock.ts -> lib/api/resources/auth/mock.ts -> lib/api/resources/orders/mock.ts -> lib/api/resources/account/mock.ts`
- 3-file cycle: `content/quiz.ts -> lib/api/schemas/discovery.ts -> lib/api/schemas/catalog.ts -> content/quiz.ts`

## Hyperedges (group relationships)
- **Cart feature data flow: reducer, storage, context, hook composing CartProvider** — docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_cartprovider, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_usecart, docs_superpowers_plans_2026_08_16_vivimoon_storefront_baseline_task9_cart_feature [EXTRACTED 1.00]
- **Four swappable architecture seams (data, theming, i18n, analytics) isolating volatility** — docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_productrepository, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_theming_seam, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_i18n_seam, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_analytics_seam [EXTRACTED 1.00]
- **Coolmate apparel patterns re-modeled for Vivimoon contact-lens domain** — docs_research_coolmate_website_analysis_product_card, docs_research_coolmate_website_analysis_pdp, docs_research_coolmate_website_analysis_color_variant_url_pattern, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_productcard, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_variant [INFERRED 0.85]

## Communities (221 total, 63 thin omitted)

### Community 0 - "common.ts"
Cohesion: 0.12
Nodes (16): upstreamBaseUrl(), upstreamTimeoutMs(), comparisonMatrixSchema, ApiError, apiErrorSchema, envelopeSchema(), ERROR_CODES, ErrorCode (+8 more)

### Community 1 - "cart.ts"
Cohesion: 0.09
Nodes (22): bundleTagSchema, cartLineSchema, cartStateSchema, nextSpendTierSchema, pricedLineSchema, PriceLineInput, priceLineInputSchema, ShippingSelection (+14 more)

### Community 2 - "addresses-manager.tsx"
Cohesion: 0.10
Nodes (30): AddressDict, EMPTY_FORM, FormState, Stage, Dict, ADR-0021, SocialAuth(), ReviewFormDict (+22 more)

### Community 3 - "apiOk"
Cohesion: 0.15
Nodes (30): DELETE(), GET(), PATCH(), POST(), jar, Order, POST(), POST() (+22 more)

### Community 4 - "apiFail"
Cohesion: 0.14
Nodes (20): GET(), GET(), GET(), GET(), GET(), get(), GET(), Ctx (+12 more)

### Community 5 - "auth.ts"
Cohesion: 0.06
Nodes (36): Auth, AuthError, findByIdentifier(), OtpRecord, otps, pendingSignups, ResetRecord, resets (+28 more)

### Community 6 - "hub.test.tsx"
Cohesion: 0.13
Nodes (15): post(), featured, renderHub(), ADR-0020, guides, ADR-0019, ADR-0019, FEATURED_LIMIT (+7 more)

### Community 7 - "dependencies"
Cohesion: 0.06
Nodes (33): @base-ui/react, class-variance-authority, clsx, embla-carousel-react, @hookform/resolvers, lucide-react, next, @next/third-parties (+25 more)

### Community 8 - "Vivimoon M2 — Purchase Core Implementation Plan"
Cohesion: 0.11
Nodes (19): File Structure, Global Constraints, M2 Definition of Done, Scope note: why `cyl`/`axis` exist in the schema but not the UI, Task 10: Order placement, Task 11: Guest → member cart merge, Task 12: Buy Now, Task 13: M2 verification (+11 more)

### Community 9 - "AccountInfo"
Cohesion: 0.16
Nodes (8): AccountInfo(), patch(), saveAccount(), savePersonal(), fmtDob(), fmtRx(), push, user

### Community 10 - "devDependencies"
Cohesion: 0.07
Nodes (29): eslint, jsdom, devDependencies, eslint, jsdom, playwright, prettier, prettier-plugin-tailwindcss (+21 more)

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
Cohesion: 0.05
Nodes (51): req(), OccasionHeader(), OccasionContent, Text, voucherSchema, accessoryOptionSchema, accessorySchema, CatalogItem (+43 more)

### Community 15 - "quick-add.tsx"
Cohesion: 0.10
Nodes (27): GENDERS, OrderActions(), HistoryLine, OrderHistoryCard(), ADR-0012, QuickAddBody(), RatingStars(), ADR-0012 (+19 more)

### Community 16 - "Product domain type"
Cohesion: 0.13
Nodes (17): Planned file structure (app/, lib/, content/, features/cart/, components/, tests/), Global constraints (Node 20+, TS strict, no hardcoded strings, no raw gtag, no data-fetching in ui/commerce components), Vivimoon Storefront Baseline Implementation Plan, Task 1: Scaffold project & tooling, Task 2: Testing setup (Vitest + RTL), Task 3: Utilities (cn, formatPrice), Task 4: Domain types, Task 5: Mock content (+9 more)

### Community 17 - "orders/mock.test.ts"
Cohesion: 0.17
Nodes (10): mockAccount, resetMockReviewsState(), ADDRESS, BASELINE_LINES, REVIEW, SINGLE, ADR-0012, ADR-0023 (+2 more)

### Community 18 - "i18n seam (locale-prefixed routes, getDictionary)"
Cohesion: 0.11
Nodes (19): Multi-language/locale switcher (topbar), Utility topbar (Coolmate), Task 7: i18n seam (config, dictionaries, middleware), Task 8: Analytics seam (GA4), Analytics seam (GA4 via typed track() wrapper), GA4 ecommerce events (view_item_list, select_item, view_item, add_to_cart, remove_from_cart, view_cart, begin_checkout, purchase), getDictionary(locale) function, @next/third-parties GoogleAnalytics component (+11 more)

### Community 19 - "support/page.tsx"
Cohesion: 0.14
Nodes (18): FaqAccordion(), FaqAnswer, entries, PolicyId, TOPIC_ICONS, BeginnerFaq(), ProductReassurance(), RETURNS_FAQ (+10 more)

### Community 20 - "Coolmate.me Feature & Structure Analysis"
Cohesion: 0.12
Nodes (16): Screen-reader-only accessible text investment, Announcement bar (Coolmate), Blog / content-marketing hub, Care & Share CSR program, Community Threads (UGC/community hub), Cookie consent banner + preference center, CXP by Coolmate (custom-print sub-brand), Footer (contact, link columns, address, certifications) (+8 more)

### Community 21 - "format.ts"
Cohesion: 0.09
Nodes (24): AccountLayout(), fetchData(), ADR-0002, formatDate(), OrderDetailView(), dict, push, refresh (+16 more)

### Community 22 - "articles/[slug]/page.tsx"
Cohesion: 0.16
Nodes (17): matchCount(), renderArticle(), ArticlePage(), ADR-0018, readingThemeSchema, articleDateline(), countReadingTheme(), READING_THEME_ENTRIES (+9 more)

### Community 23 - "checkout.ts"
Cohesion: 0.10
Nodes (17): ADDRESS, LINES, isPhone(), Address, addressLabelSchema, addressSchema, shippingOptionSchema, ShippingQuoteRequest (+9 more)

### Community 24 - "Two-tier component architecture (ui/ vs commerce/)"
Cohesion: 0.15
Nodes (14): Task 12: Carousels & CategoryGrid, Task 13: Layout chrome (AnnouncementBar, Header, MegaNav, LocaleSwitcher, Footer), Task 14: Home page, Task 15: Collection listing page + filters, CartLineItem component, CategoryGrid component, CollectionCarousel component, Two-tier component architecture (ui/ vs commerce/) (+6 more)

### Community 25 - "Product Detail Page (PDP) structure"
Cohesion: 0.20
Nodes (10): Color variants as distinct URLs (?color=slug) for SEO/deep-linking, CoolClub loyalty program + CoolCash currency, Fabric-technology brand system (cross-cutting taxonomy: CoolDry, CoolSoft, CoolRib, CoolFlex, ZeroMark), Fit-feedback histogram (Tight/True-to-size/Loose) in reviews, Product Detail Page (PDP) structure, Task 16: PDP components (Gallery, VariantSelector, SpecTable, ReviewsList), Task 17: PDP page + Add-to-cart, Variant domain type (+2 more)

### Community 26 - "product/[slug]/page.tsx"
Cohesion: 0.12
Nodes (23): approvedReviews(), ProductPage(), ADR-0002, renderProduct(), renderFaq(), parseTopic(), SupportFaqPage(), ADR-0019 (+15 more)

### Community 27 - "nav-destinations.test.ts"
Cohesion: 0.16
Nodes (15): SupportPage(), renderHub(), ADR-0022, getNavItems(), NavItem, editorial, Editorial, facetHrefs() (+7 more)

### Community 28 - "editorial.ts"
Cohesion: 0.12
Nodes (17): MakeupLookCard, MakeupLooks(), cards, ADR-0018, makeupLooks, Article, articleQuerySchema, articleSchema (+9 more)

### Community 29 - "account/mock.ts"
Cohesion: 0.06
Nodes (27): ADDRESS, jar, addressErrorResponse(), DELETE(), PATCH(), GET(), POST(), jar (+19 more)

### Community 30 - "Vivimoon Storefront Baseline Design Spec"
Cohesion: 0.24
Nodes (11): Gender filter toggle (in-place homepage filtering), Hero banner carousel (7 slides), Homepage structure (hero carousel, promo tiles, category grid), Product card component (hover-swap, swatches, badges, price), Themed collection sections with product carousels, Build sequence (13 high-level steps), Baseline goals (demoable bilingual storefront, clean seams, prop-driven components), Explicit non-goals (Rx upload, loyalty, real payment, real DB, auth, deferred with seams) (+3 more)

### Community 31 - "cart-store.ts"
Cohesion: 0.10
Nodes (28): ORDER_RESPONSE, renderCheckoutPage(), fetchRoutingTo(), json(), PRICED_RESPONSE, makeLine(), seedLastOrder(), cartCount() (+20 more)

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
Cohesion: 0.10
Nodes (20): ADR-0022, joinIn(), mockOrders, Orders, REQ, randomId(), randomSuffix(), resetMockOrdersState() (+12 more)

### Community 38 - "Aqua Daily 2 (Placeholder Image)"
Cohesion: 0.50
Nodes (4): Aqua Daily 1 (placeholder image), Aqua Daily 2 (Placeholder Image), Blank Placeholder Graphic, Aqua Daily Product Line

### Community 39 - "Torica Biweekly Product Image (Blank Placeholder)"
Cohesion: 0.50
Nodes (4): Torica Biweekly Product Image (Blank Placeholder), Biweekly Variant/Frequency Concept, Empty/Unrendered Placeholder Asset, Torica Product Line

### Community 40 - "hazel-monthly-1.jpg (blank placeholder image)"
Cohesion: 0.67
Nodes (3): hazel-monthly-1.jpg (blank placeholder image), Hazel Monthly Product (inferred subscription/monthly product line), Placeholder / Blank Image Concept

### Community 41 - "order-summary.tsx"
Cohesion: 0.14
Nodes (17): OrderSummary(), dict, ADR-0012, Card(), CardAction(), CardContent(), CardDescription(), CardFooter() (+9 more)

### Community 42 - "Triage"
Cohesion: 0.06
Nodes (29): Bad agent brief, Behavioral, not procedural, Complete acceptance criteria, Durability over precision, Examples, Explicit scope boundaries, Good agent brief (bug), Good agent brief (enhancement) (+21 more)

### Community 46 - "source-files.ts"
Cohesion: 0.22
Nodes (11): ADR-0016, handlers, ADR-0028, isStory(), isTest(), isVendored(), SKIP, sourceFiles() (+3 more)

### Community 61 - "M1 Foundation — progress ledger"
Cohesion: 0.22
Nodes (8): M1 Foundation — progress ledger, M2 Task 11 — Guest → member cart merge (2026-09-02), M2 Task 12 — Buy Now (2026-09-02), M2 Task 13 — M2 verification (2026-09-02), M2 Task 5 — RxSelector and Rx-aware add-to-cart (2026-08-31), M2 Task 6 — Server-owned pricing and auto-voucher (2026-08-31), M2 Task 7 — Cart page renders server prices (2026-08-31), M4 Task 9 — M4 verification (2026-09-05)

### Community 62 - "Issue tracker: GitHub"
Cohesion: 0.29
Nodes (6): Conventions, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 63 - "schemas/orders.ts"
Cohesion: 0.12
Nodes (15): ADR-0012, giftLineSchema, priceCartRequestSchema, currencySchema, lineReviewSchema, NotificationChannel, OrderLine, orderLineSchema (+7 more)

### Community 64 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 65 - "lineKey"
Cohesion: 0.12
Nodes (17): CartLineItem(), dict, line, lineWithRx, rx, makeLine(), freshStore(), makeLine() (+9 more)

### Community 66 - "search-box.test.tsx"
Cohesion: 0.29
Nodes (4): api, field(), found, popularSearches

### Community 68 - "bundle-offer.test.tsx"
Cohesion: 0.07
Nodes (17): add, push, dict, push, bundleAccessories, dict, mockedApiRequest, singleLens (+9 more)

### Community 69 - "cn"
Cohesion: 0.09
Nodes (33): CopyButton(), HomeSection(), ADR-0013, DialogOverlay(), Pagination(), PaginationContent(), PaginationEllipsis(), PaginationItem() (+25 more)

### Community 70 - "quiz-card.tsx"
Cohesion: 0.19
Nodes (14): QuizFlow(), goNext(), noSubscribe(), QuizCard(), quizResultsHref(), QuizStartLink(), savedQuizAnswers(), saveQuizAnswers() (+6 more)

### Community 71 - "qr-transfer-view.tsx"
Cohesion: 0.12
Nodes (18): metadata, ADR-0002, ADR-0022, mmss(), QrLine, QrTransferView(), dict, LINES (+10 more)

### Community 72 - "dictionaries.ts"
Cohesion: 0.10
Nodes (28): AboutPage(), AddressesPage(), fetchAddresses(), FavoritesPage(), fetchOrder(), OrderDetailPage(), OrderHistoryPage(), AccountPage() (+20 more)

### Community 73 - "schemas/support.ts"
Cohesion: 0.13
Nodes (14): faqEntries, ADR-0019, FaqEntry, faqEntrySchema, guideFeedbackSchema, guideSchema, GuideStep, guideStepSchema (+6 more)

### Community 74 - "spec-table.tsx"
Cohesion: 0.38
Nodes (5): SpecTable(), baseSpecs, dict, ADR-0011, ProductSpecs

### Community 75 - "Process"
Cohesion: 0.15
Nodes (12): 1. Gather context, 2. Explore the codebase (optional), 3. Draft vertical slices, 4. Quiz the user, 5. Publish the tickets to the configured tracker, Acceptance criteria, Blocked by, <NN>: <Ticket title> (+4 more)

### Community 76 - "Vivimoon M1 — Foundation Implementation Plan"
Cohesion: 0.11
Nodes (18): File Structure, Global Constraints, M1 Definition of Done, Task 10: Browser API client, session sync, and the sign-in / sign-up pages, Task 11: Forgot-password OTP flow, Task 12: Account resource and route handlers, Task 13: Account page, route guards, and M1 verification, Task 1: API config and response envelope (+10 more)

### Community 77 - "cart-line-item.tsx"
Cohesion: 0.12
Nodes (25): chipPower(), LensChips(), ADR-0012, PowerSelect(), formatLineSummary(), formatPower(), formatPowers(), LineSummary() (+17 more)

### Community 78 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build-storybook, dev, lint, start, storybook, test (+5 more)

### Community 79 - "vi.ts"
Cohesion: 0.10
Nodes (16): definition, mockedApiRequest, push, ComparisonDialog(), matrix, items, product, videos (+8 more)

### Community 80 - "editorial/mock.ts"
Cohesion: 0.23
Nodes (12): mockEditorial, searchable(), ArticleQuery, Topic, FaqQuery, filterFaqEntries(), searchable(), ADR-0020 (+4 more)

### Community 81 - "add-to-cart.tsx"
Cohesion: 0.16
Nodes (13): AddToCart(), ADR-0023, defaultRxDraft, draftFromDefaultRx(), draftToRx(), POWER_GUIDE_SLUG, RxDraft, RxSelector() (+5 more)

### Community 82 - "cart/page.test.tsx"
Cohesion: 0.27
Nodes (9): lens(), makeLine(), mockedApiRequest, push, realPricing(), renderCartPage(), renderWithStaleLine(), track (+1 more)

### Community 83 - "Vivimoon M4 — Discovery Implementation Plan"
Cohesion: 0.13
Nodes (15): File Structure, Global Constraints, M4 Definition of Done, Scope note: the §6/§10 eyeEnlargement conflict, Task 1: Mirrored reviews — source badge, Task 2: Comparison — eye-enlargement banding, schemas, discovery resource, Task 3: Comparison — store, toggle, persistent tray, Task 4: Comparison — matrix Dialog (+7 more)

### Community 84 - "articles/page.tsx"
Cohesion: 0.12
Nodes (27): fetchFavorites(), fetchLoyalty(), formatDate(), LoyaltyPage(), fetchOrders(), discountLabel(), fetchVouchers(), formatDate() (+19 more)

### Community 89 - "orders/route.test.ts"
Cohesion: 0.20
Nodes (6): ADDRESS, BASELINE_LINES, jar, RX, ADR-0012, ADR-0025

### Community 90 - "cn.ts"
Cohesion: 0.09
Nodes (19): ArticleCard, ArticleCards(), BrandStory(), BrandStoryImage, CategoryGrid(), COLUMN_CLASSES, ContentCard, ContentCarousel() (+11 more)

### Community 92 - "mega-nav.tsx"
Cohesion: 0.20
Nodes (15): ITEM_CLASS, MegaNav(), NavigationMenu(), NavigationMenuContent(), NavigationMenuIndicator(), NavigationMenuItem(), NavigationMenuLink(), NavigationMenuList() (+7 more)

### Community 93 - "aspect-ratio.stories.tsx"
Cohesion: 0.40
Nodes (4): AspectRatio(), Desktop, meta, Story

### Community 94 - "quiz-scoring.ts"
Cohesion: 0.16
Nodes (14): quizScope(), QuizQuestion, accumulateWeights(), productTags(), QUIZ_MATCH_SHARE, quizMatches(), scoreQuiz(), SINGLE_VALUED (+6 more)

### Community 96 - "to-spec/SKILL.md"
Cohesion: 0.22
Nodes (8): Further Notes, Implementation Decisions, Out of Scope, Problem Statement, Process, Solution, Testing Decisions, User Stories

### Community 100 - "collection/[slug]/page.tsx"
Cohesion: 0.09
Nodes (33): ArticlesPage(), readSort(), readTheme(), CollectionPage(), resolveTitle(), resolveVariant(), coloredProduct, colorlessProduct (+25 more)

### Community 101 - "5. Migration Strategy"
Cohesion: 0.33
Nodes (6): 5. Migration Strategy, Adapting drift, Conformance suite, Cutover order, Per-resource cutover, Runtime validation

### Community 104 - "collection-filters.tsx"
Cohesion: 0.08
Nodes (50): ActiveFilters(), CheckRow(), Chip(), ClearRxFilter(), CollectionFilters(), CollectionFiltersSheet(), CollectionImageView(), CollectionLoadMore() (+42 more)

### Community 109 - "newsletter/route.ts"
Cohesion: 0.25
Nodes (9): POST(), post(), newsletter, mockNewsletter, Newsletter, SubscribeRequest, subscribeRequestSchema, SubscriptionAck (+1 more)

### Community 110 - "1. Overview"
Cohesion: 0.50
Nodes (4): 1. Overview, Baseline non-goals now in scope, Goals, Non-goals

### Community 111 - "order-history-card.test.tsx"
Cohesion: 0.24
Nodes (8): dict, line(), order(), product(), push, refresh, renderCard(), RX

### Community 112 - "3. Architecture — the proxy seam"
Cohesion: 0.67
Nodes (3): 3. Architecture — the proxy seam, Configuration, Resource layout

### Community 113 - "lens-facets.ts"
Cohesion: 0.07
Nodes (42): BRAND_STORY_IMAGES, HomePage(), TV_THUMBS, GLYPHS, TrustBadge, TrustBadges(), FacetBrowser(), Swatches() (+34 more)

### Community 114 - "checkout-guest-member.test.tsx"
Cohesion: 0.17
Nodes (9): api(), HOME, json(), NEW, OFFICE, ORDER, PRICED, push (+1 more)

### Community 115 - "payments.ts"
Cohesion: 0.13
Nodes (15): POST(), payments, mockPayments, PaymentError, Payments, ADR-0025, IntentMethod, intentMethodSchema (+7 more)

### Community 116 - "tier.stories.tsx"
Cohesion: 0.21
Nodes (11): Badges, meta, names, Story, Tags, tagIcon, tagLook, Tier (+3 more)

### Community 117 - "sign-up.test.tsx"
Cohesion: 0.20
Nodes (5): SignUpForm(), authenticate(), done(), push, user

### Community 118 - "Vivimoon.vn — Live Site Data-Model Audit"
Cohesion: 0.40
Nodes (4): 1. Site structure, 2. Product detail page — data fields observed, 3. Open question — not acted on, Vivimoon.vn — Live Site Data-Model Audit

### Community 119 - "review-media-field.tsx"
Cohesion: 0.18
Nodes (10): ACCEPT, Kind, kindOf(), MediaDict, MediaState, Upload, REVIEW_MEDIA_LIMITS, ReviewMediaRef (+2 more)

### Community 120 - "reviews-list.tsx"
Cohesion: 0.19
Nodes (13): ReviewCard(), ReviewsList(), ReviewsSummary(), SUB_RATINGS, TAGS, ReviewFilter, filterReviews(), reviewStats() (+5 more)

### Community 121 - "What the frontend expects of the backend"
Cohesion: 0.22
Nodes (8): Looking an order up, Open questions for the backend, Placing an order, Pricing a cart, Provisional values, Reviews, Verifying a phone, What the frontend expects of the backend

### Community 122 - "account-shell.tsx"
Cohesion: 0.40
Nodes (3): AccountShell(), AccountShellDict, dict

### Community 123 - "filter-chip.stories.tsx"
Cohesion: 0.33
Nodes (5): FilterChip(), Desktop, meta, Mobile, Story

### Community 124 - "loyalty/mock.ts"
Cohesion: 0.11
Nodes (17): loyaltyHistory, mockAuth, resetMockAuthState(), ADR-0028, entry(), held, Loyalty, mockLoyalty (+9 more)

### Community 125 - "alert.tsx"
Cohesion: 0.18
Nodes (9): GuideFeedback(), mockedApiRequest, Alert(), AlertAction(), AlertTitle(), alertVariants, Desktop, meta (+1 more)

### Community 126 - "lens-viewer.tsx"
Cohesion: 0.14
Nodes (11): LensViewer(), Slide, Tab, TABS, gallery, tones, videos, ViewerVideo (+3 more)

### Community 129 - "Locale"
Cohesion: 0.08
Nodes (27): ComparisonTray(), ARRIVAL_FORMAT, ShippingQuote, ICONS, ADR-0003, AnnouncementBar(), BoundaryStrings, BoundaryStringsContext (+19 more)

### Community 130 - "api/config.ts"
Cohesion: 0.13
Nodes (14): GET(), GET(), ApiMode, DEPENDS_ON, rawMode(), readMode(), resolveMode(), ResourceName (+6 more)

### Community 131 - "sheet.tsx"
Cohesion: 0.22
Nodes (10): Sheet(), SheetContent(), SheetDescription(), SheetHeader(), SheetOverlay(), SheetTitle(), SheetTrigger(), meta (+2 more)

### Community 132 - "media/route.test.ts"
Cohesion: 0.15
Nodes (4): jar, send(), sendRaw(), Upload

### Community 136 - "compare-store.ts"
Cohesion: 0.18
Nodes (9): CompareToggle(), mockedApiRequest, COMPARE_CAP, COMPARE_STORAGE, CompareState, CompareStore, mergeIds(), freshStore() (+1 more)

### Community 137 - "package.json"
Cohesion: 0.50
Nodes (3): name, private, version

### Community 140 - "rx.ts"
Cohesion: 0.09
Nodes (27): AXIS_STEPS, defaultSphSchema, LensType, lineRxSchema, purchaseUnitSchema, Rx, RX_LENS_TYPE, RxEye (+19 more)

### Community 141 - "mock/index.ts"
Cohesion: 0.11
Nodes (16): mockedFetchViaSelf, ADR-0002, addresses, favorites, HOME_ADDRESS, OFFICE_ADDRESS, orders, ADR-0026 (+8 more)

### Community 142 - "discovery.ts"
Cohesion: 0.10
Nodes (24): GET(), quiz, QUIZ_MATCHES, discovery, Discovery, DiscoveryError, mockDiscovery, toComparisonRow() (+16 more)

### Community 143 - "readSessionUserId"
Cohesion: 0.09
Nodes (20): POST(), POST(), jar, VALID, GET(), actionRequestSchema, GET(), ADR-0022 (+12 more)

### Community 149 - "heart.tsx"
Cohesion: 0.33
Nodes (5): Heart(), sizes, meta, States, Story

### Community 152 - "catalog/mock.ts"
Cohesion: 0.08
Nodes (31): collections, applies(), Catalog, FacetCounts, FacetDef, FacetKey, HelpfulVoteResult, helpfulVotes (+23 more)

### Community 153 - "foundations.stories.tsx"
Cohesion: 0.17
Nodes (9): bodies, colors, ColorTokens, EffectStyles, meta, shadows, Story, TextStyles (+1 more)

### Community 154 - "app/layout.tsx"
Cohesion: 0.26
Nodes (6): mightyWings, utmAvo, metadata, CartHydrator(), CompareHydrator(), preview

### Community 155 - "wayfinder/SKILL.md"
Cohesion: 0.17
Nodes (11): Chart the map, Fog of war, Invocation, Out of scope, Plan, don't do, Refer by name, The Map, The map body (+3 more)

### Community 157 - "success-view.tsx"
Cohesion: 0.12
Nodes (16): confirmationLine(), FirstWearRead, LastOrder, OrderInfo(), SuccessView(), dict, READS, ADR-0021 (+8 more)

### Community 160 - "pricing/mock.ts"
Cohesion: 0.09
Nodes (24): earnedBy(), bestVoucher(), chosenVoucher(), mockPricing, Pricing, BASELINE_LINES, SINGLE, ADR-0012 (+16 more)

### Community 161 - "guide.test.tsx"
Cohesion: 0.15
Nodes (10): renderIndex(), renderGuide(), GuidePage(), articles, readingMinutes(), ADR-0005, defaultLocale, locales (+2 more)

### Community 162 - "checkout-view.tsx"
Cohesion: 0.13
Nodes (18): AddressCards(), ADDRESS_FIELDS, FieldName, placedOrderPath(), ADR-0012, ADR-0022, ADR-0024, ADR-0025 (+10 more)

### Community 164 - "review-form.test.tsx"
Cohesion: 0.15
Nodes (5): handleSubmit(), body(), dict, FakeXHR, fillValid()

### Community 165 - "success/page.tsx"
Cohesion: 0.27
Nodes (9): etaDaysOf(), FIRST_WEAR_ARTICLES, FIRST_WEAR_VIDEO, firstWearReads(), metadata, readOrder(), SuccessPage(), ADR-0002 (+1 more)

### Community 166 - "review-source-badge.tsx"
Cohesion: 0.29
Nodes (6): ReviewSourceBadge(), Badge(), badgeVariants, Desktop, meta, Story

### Community 167 - "orders-loyalty-award.test.ts"
Cohesion: 0.25
Nodes (4): ADDRESS, jar, LINES, RX

### Community 168 - "helpful/route.test.ts"
Cohesion: 0.39
Nodes (5): ctx(), jar, req(), unvote(), vote()

### Community 169 - "track/page.tsx"
Cohesion: 0.15
Nodes (13): lookUpOrder(), metadata, mockedFetchViaSelf, order, renderPage(), session, TrackOrderPage(), ADR-0002 (+5 more)

### Community 170 - "toast.stories.tsx"
Cohesion: 0.22
Nodes (7): Desktop, meta, Mobile, Story, Toast(), ToastTone, tones

### Community 171 - "fill"
Cohesion: 0.11
Nodes (22): WriteReviewPage(), FirstWearReads(), CarouselNav(), CollectionCarousel(), ComfortHighlight(), withProducts(), ProductCard(), ProductVideoCard (+14 more)

### Community 173 - "use-comparison.test.ts"
Cohesion: 0.36
Nodes (4): mockedApiRequest, useComparisonMatrix(), UseComparisonMatrixResult, ComparisonMatrix

### Community 175 - "cancel/route.test.ts"
Cohesion: 0.50
Nodes (3): jar, params(), post()

### Community 176 - "price/route.ts"
Cohesion: 0.18
Nodes (7): POST(), BASELINE_LINES, jar, SINGLE, ADR-0023, pricing, PricingError

### Community 177 - "vouchers/mock.ts"
Cohesion: 0.33
Nodes (4): vouchers, mockVouchers, Vouchers, Voucher

### Community 178 - "cookie.ts"
Cohesion: 0.08
Nodes (15): jar, jar, jar, ADDRESS, jar, LINES, RX, jar (+7 more)

### Community 179 - "tabs.stories.tsx"
Cohesion: 0.23
Nodes (9): Desktop, meta, Mobile, Story, Tabs(), TabsContent(), TabsList(), tabsListVariants (+1 more)

### Community 180 - "power-chip.tsx"
Cohesion: 0.33
Nodes (5): PowerChip(), Desktop, meta, Story, ADR-0027

### Community 181 - "filter-toggle.tsx"
Cohesion: 0.33
Nodes (5): FilterToggle(), Desktop, meta, Story, ADR-0027

### Community 182 - "AddressesManager"
Cohesion: 0.20
Nodes (4): AddressesManager(), NON_DEFAULT, toFormState(), SavedAddress

### Community 183 - "ForgotPasswordForm"
Cohesion: 0.36
Nodes (6): ForgotPasswordForm(), reportServer(), requestCode(), submitPassword(), verifyCode(), push

### Community 185 - "quantity-stepper.stories.tsx"
Cohesion: 0.25
Nodes (6): QuantityStepper(), Desktop, meta, Mobile, props, Story

### Community 186 - "label.stories.tsx"
Cohesion: 0.33
Nodes (5): Label(), Desktop, meta, Mobile, Story

### Community 187 - "spend-tiers.ts"
Cohesion: 0.33
Nodes (5): SPEND_TIERS, spendTiersFor(), TIER_GIFT_VARIANT_ID, NextSpendTier, SpendTier

### Community 188 - "price/route.test.ts"
Cohesion: 0.33
Nodes (4): BASELINE_LINES, RX, ADR-0012, pricedCartSchema

### Community 193 - "reviews-list.test.tsx"
Cohesion: 0.33
Nodes (3): base, fetchMock, reviews

### Community 197 - ".storybook/vitest.setup.ts"
Cohesion: 0.53
Nodes (4): nextFrame(), pageHeight(), resizeAndSettle(), until()

### Community 198 - "otp-box.tsx"
Cohesion: 0.40
Nodes (4): OtpBox(), Desktop, meta, Story

### Community 199 - "radio.tsx"
Cohesion: 0.40
Nodes (4): Radio(), Desktop, meta, Story

### Community 200 - "product-tag.tsx"
Cohesion: 0.38
Nodes (5): ProductTag(), productTagVariants, meta, Story, Tags

### Community 201 - "mini-cart.tsx"
Cohesion: 0.09
Nodes (30): CartView(), CheckoutView(), BundleOffer(), ADR-0003, Card, CartUpsell(), lineTitle(), describe() (+22 more)

### Community 202 - "Task 18: Cart page + line item + order summary"
Cohesion: 0.33
Nodes (6): Task 18: Cart page + line item + order summary, Task 19: Checkout + success (stubbed payment), Task 20: Final verification (responsive, a11y, build, tests), OrderSummary component, Pages table (Home, Collection, PDP, Cart, Checkout, Checkout success), Testing strategy (Vitest unit + RTL component tests)

### Community 203 - "skeleton.tsx"
Cohesion: 0.40
Nodes (4): Skeleton(), Desktop, meta, Story

### Community 204 - "cart-view.tsx"
Cohesion: 0.17
Nodes (14): FavoritesGrid(), addToCart(), ADR-0003, ADR-0012, ProductGrid(), products, Gtag, product (+6 more)

### Community 205 - "write-review-button.test.tsx"
Cohesion: 0.18
Nodes (4): fetchMock, LINE, OTHER, push

### Community 207 - "Reference"
Cohesion: 0.40
Nodes (4): Files, Implementation vs Review, Reference, Steps

### Community 212 - "Coding standards"
Cohesion: 0.20
Nodes (9): Coding standards, Copy and i18n, Data and seams, Derived values, Money and cart, Testing, TypeScript and schemas, UI (+1 more)

### Community 214 - "button.tsx"
Cohesion: 0.09
Nodes (22): LocaleError(), LocaleNotFound(), RootNotFound(), LeadArticle(), OrderLineReview(), TONE, PriceTag(), QuickAdd() (+14 more)

### Community 215 - "list-id.ts"
Cohesion: 0.36
Nodes (6): collectionListId(), MEMBERSHIP_FILTERS, normalizeColors(), COLLECTION_COLORS, idFor(), ProductQuery

### Community 218 - "client.ts"
Cohesion: 0.08
Nodes (23): remove(), moveToFavorites(), signOut(), PointsBlock(), FavoriteButton(), toggle(), HelpfulButton(), fetchMock (+15 more)

### Community 219 - "Review"
Cohesion: 0.50
Nodes (3): Review, ReviewSource, ReviewTag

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
- **1008 isolated node(s):** `npx`, `config`, `preview`, `Stage`, `push` (+1003 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **63 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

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