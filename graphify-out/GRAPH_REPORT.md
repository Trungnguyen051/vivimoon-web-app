# Graph Report - integration  (2026-12-19)

## Corpus Check
- 720 files · ~714,223 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 3757 nodes · 10146 edges · 232 communities (162 shown, 70 thin omitted)
- Extraction: 99% EXTRACTED · 1% INFERRED · 0% AMBIGUOUS · INFERRED: 101 edges (avg confidence: 0.83)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `d4b39545`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- api/config.ts
- cart.ts
- review-form.tsx
- tests/auth-popup.tsx
- apiOk
- auth/mock.ts
- hub.test.tsx
- dependencies
- Vivimoon M2 — Purchase Core Implementation Plan
- auth-store.ts
- devDependencies
- Vivimoon — Client Scope Design Spec
- compilerOptions
- components.json
- catalog.ts
- complete-profile-step.tsx
- Product domain type
- lens-facets.ts
- i18n seam (locale-prefixed routes, getDictionary)
- support/page.tsx
- Coolmate.me Feature & Structure Analysis
- auth-popup.stories.tsx
- article-page.test.tsx
- sign-up-step.tsx
- Two-tier component architecture (ui/ vs commerce/)
- Product Detail Page (PDP) structure
- product/[slug]/page.tsx
- guide.test.tsx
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
- separator.tsx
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
- dictionaries.ts
- products/search.ts
- triage-labels.md
- mini-cart.tsx
- cn
- quiz-card.tsx
- success/page.tsx
- getDictionary
- footer.tsx
- spec-table.tsx
- Process
- Vivimoon M1 — Foundation Implementation Plan
- add-to-cart.tsx
- scripts
- en.ts
- editorial/mock.ts
- pricing/mock.ts
- cart/page.test.tsx
- Vivimoon M4 — Discovery Implementation Plan
- fill.ts
- 0001-proxy-seam-replaces-repository-interface.md
- 0002-server-components-self-fetch-mutable-state.md
- 0003-client-never-computes-money.md
- auth.ts
- products/page.tsx
- shadcn
- mega-nav.test.tsx
- account-menu.stories.tsx
- quiz-scoring.ts
- 0016-ui-primitives-move-to-base-ui.md
- to-spec/SKILL.md
- 0017-expiry-is-shopper-facing-replacement-is-the-wire-name.md
- 0004-rx-schema-ships-cyl-axis-before-toric-ui.md
- 0005-eye-enlargement-computed-not-stored.md
- variant-selector.tsx
- 5. Migration Strategy
- 0006-guest-order-tracking-via-emailed-link.md
- 0007-payment-ui-branches-on-intent-shape.md
- collection-filters.tsx
- 0008-cart-hydration-gate-flag.md
- 0009-session-tokens-signed-and-expiring.md
- newsletter/route.ts
- 1. Overview
- cn.ts
- 3. Architecture — the proxy seam
- lens-entries.ts
- checkout-guest-member.test.tsx
- payments.ts
- schemas/loyalty.ts
- forgot-password-step.stories.tsx
- Vivimoon.vn — Live Site Data-Model Audit
- review-media-field.tsx
- reviews-list.test.tsx
- What the frontend expects of the backend
- account-shell.test.tsx
- schemas/support.ts
- loyalty/mock.ts
- mobile-nav.stories.tsx
- lens-viewer.tsx
- 0010-product-line-excludes-correction-complexity.md
- 0011-eye-enlargement-derives-from-graphic-diameter.md
- homePath
- [locale]/layout.tsx
- sheet.tsx
- catalog/index.ts
- 0013-pages-own-their-width.md
- 0012-unavailable-cart-lines-are-reported-not-dropped.md
- Pages run full-bleed with 40px gutters; `PageContainer` no longer caps at `max-w-7xl`
- compare-store.ts
- package.json
- Cart Lines carry a Purchase Unit; a lens is priced per single lens
- Guest orders earn Held Points, credited when an account verifies the phone
- rx.ts
- mock/index.ts
- discovery/mock.ts
- discovery.ts
- Checkout offers QR transfer, cash on delivery and e-wallet; email becomes optional
- An Article's inline products come from its Reading Theme, not from the Article
- A Guide is a fixed-layout document, and not an Article
- The Support search box filters FAQ Entries; it is not storefront search
- heart.stories.tsx
- @types/react
- 0014-image-optimization-is-on.md
- catalog/mock.ts
- foundations.stories.tsx
- header.stories.tsx
- wayfinder/SKILL.md
- eslint-config-next
- success-view.tsx
- Order lookup is by order code alone, shown inline
- A phone sign-up is not an account until its OTP is verified
- site-shell.tsx
- articles/page.tsx
- account-menu.tsx
- review-form.test.tsx
- bundle-offer.test.tsx
- badge.tsx
- site-shell.stories.tsx
- signed-out.test.tsx
- guard-bash.mjs
- toast-store.ts
- fill
- use-comparison.test.ts
- sign-out.test.tsx
- Guest orders join the account that verifies their phone
- order-detail-view.test.tsx
- price/route.ts
- welcome-step.stories.tsx
- cookie.ts
- order-history-card.test.tsx
- power-chip.tsx
- nav-destinations.test.ts
- apiRequest
- Task 13: Layout chrome (AnnouncementBar, Header, MegaNav, LocaleSwitcher, Footer)
- Figma owns the look, the code owns behaviour
- quantity-stepper.stories.tsx
- checkout-price-preview.test.tsx
- read-account.test.ts
- expiry-vocabulary.test.ts
- @storybook/addon-vitest
- @storybook/nextjs-vite
- tailwindcss
- @testing-library/jest-dom
- typescript
- @vitest/browser-playwright
- main.ts
- code-step.tsx
- address-cards.tsx
- product-tag.tsx
- checkout-view.tsx
- Task 18: Cart page + line item + order summary
- skeleton.tsx
- collection/[slug]/page.tsx
- favorite-button.test.tsx
- (flow)/layout.tsx
- Reference
- Sign-in is a pop-up over the page, not a page
- Vivimoon
- IMPLEMENTER.md
- @vitest/browser
- Coding standards
- 0028-the-backend-owns-commerce-rules-the-mock-stands-in-for-it.md
- button.stories.tsx
- list-id.ts
- useSessionStore
- The Support hub is the only FAQ, policies are pages, and Article text has blocks
- Sign-in is by phone and password only, and the welcome steps belong to sign-up
- A sticky bar is the only action on cart and checkout; checkout holds no voucher or points control
- An order says which actions it allows, and the voucher wallet is the member's own
- 0029-paths-stay-english-vietnamese-is-the-default-the-language-switch-is-hidden.md
- 0031-search-results-are-their-own-page.md
- 0033-home-is-a-splash-at-home-products-home-is-at-products.md
- 0034-one-site-shell-on-every-page-except-home.md
- 0036-one-product-list-tiles-and-the-quiz-are-filters-on-it.md
- 0037-the-product-page-shows-what-figma-draws-one-buy-box-serves-four-places.md

## God Nodes (most connected - your core abstractions)
1. `cn()` - 265 edges
2. `getDictionary()` - 152 edges
3. `fill()` - 137 edges
4. `Locale` - 96 edges
5. `apiOk()` - 90 edges
6. `Dictionary` - 89 edges
7. `apiFail()` - 75 edges
8. `apiRequest()` - 67 edges
9. `useSessionStore` - 64 edges
10. `isLocale()` - 60 edges

## Surprising Connections (you probably didn't know these)
- `handleSubmit()` --indirect_call--> `lineKey()`  [INFERRED]
  components/commerce/review-form.tsx → lib/cart/line-key.ts
- `README.md: Vivimoon Next.js project README` --semantically_similar_to--> `Tech stack (Next.js App Router, React 19, TS strict, Tailwind v4, shadcn/ui, embla, RHF+zod, GA4, Vitest)`  [INFERRED] [semantically similar]
  README.md → docs/superpowers/specs/2026-08-16-vivimoon-storefront-baseline-design.md
- `shell()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/account/account-shell.test.tsx → lib/i18n/dictionaries.ts
- `renderCheckoutPage()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/checkout/(flow)/checkout-buy-now.test.tsx → lib/i18n/dictionaries.ts
- `fillRequiredFields()` --calls--> `enter()`  [EXTRACTED]
  app/[locale]/checkout/(flow)/checkout-buy-now.test.tsx → tests/enter.ts

## Import Cycles
- 3-file cycle: `lib/api/resources/account/mock.ts -> lib/api/resources/auth/mock.ts -> lib/api/resources/orders/mock.ts -> lib/api/resources/account/mock.ts`
- 3-file cycle: `lib/products/lens-facets.ts -> lib/products/listing-url.ts -> lib/products/plp-card.ts -> lib/products/lens-facets.ts`
- 3-file cycle: `content/quiz.ts -> lib/api/schemas/discovery.ts -> lib/api/schemas/catalog.ts -> content/quiz.ts`

## Hyperedges (group relationships)
- **Cart feature data flow: reducer, storage, context, hook composing CartProvider** — docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_cartprovider, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_usecart, docs_superpowers_plans_2026_08_16_vivimoon_storefront_baseline_task9_cart_feature [EXTRACTED 1.00]
- **Four swappable architecture seams (data, theming, i18n, analytics) isolating volatility** — docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_productrepository, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_theming_seam, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_i18n_seam, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_analytics_seam [EXTRACTED 1.00]
- **Coolmate apparel patterns re-modeled for Vivimoon contact-lens domain** — docs_research_coolmate_website_analysis_product_card, docs_research_coolmate_website_analysis_pdp, docs_research_coolmate_website_analysis_color_variant_url_pattern, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_productcard, docs_superpowers_specs_2026_08_16_vivimoon_storefront_baseline_design_variant [INFERRED 0.85]

## Communities (232 total, 70 thin omitted)

### Community 0 - "api/config.ts"
Cohesion: 0.11
Nodes (20): GET(), POST(), ApiMode, DEPENDS_ON, rawMode(), readMode(), resolveMode(), ResourceName (+12 more)

### Community 1 - "cart.ts"
Cohesion: 0.09
Nodes (25): bundleTagSchema, cartLineSchema, cartStateSchema, giftLineSchema, MAX_LINE_QUANTITY, nextSpendTierSchema, pricedLineSchema, PriceLineInput (+17 more)

### Community 2 - "review-form.tsx"
Cohesion: 0.07
Nodes (32): ReviewFormDict, StarInput(), SUB_RATINGS, SubRatingKey, TAGS, Field(), FieldContent(), FieldDescription() (+24 more)

### Community 3 - "tests/auth-popup.tsx"
Cohesion: 0.08
Nodes (52): router, renderOnResendRow(), router, network(), profileTitle(), router, SAVED, toCompleteProfile() (+44 more)

### Community 4 - "apiOk"
Cohesion: 0.10
Nodes (53): addressErrorResponse(), DELETE(), PATCH(), GET(), POST(), DELETE(), GET(), POST() (+45 more)

### Community 5 - "auth/mock.ts"
Cohesion: 0.05
Nodes (37): Auth, AuthError, findByIdentifier(), identityKey(), LOCK_MS, loginTally, MAX_TRIES, mockAuth (+29 more)

### Community 6 - "hub.test.tsx"
Cohesion: 0.13
Nodes (16): post(), featured, renderHub(), ADR-0020, SupportPage(), renderHub(), guides, ADR-0019 (+8 more)

### Community 7 - "dependencies"
Cohesion: 0.06
Nodes (33): @base-ui/react, class-variance-authority, clsx, embla-carousel-react, @hookform/resolvers, lucide-react, next, @next/third-parties (+25 more)

### Community 8 - "Vivimoon M2 — Purchase Core Implementation Plan"
Cohesion: 0.11
Nodes (19): File Structure, Global Constraints, M2 Definition of Done, Scope note: why `cyl`/`axis` exist in the schema but not the UI, Task 10: Order placement, Task 11: Guest → member cart merge, Task 12: Buy Now, Task 13: M2 verification (+11 more)

### Community 9 - "auth-store.ts"
Cohesion: 0.08
Nodes (33): ForgotPasswordOpener(), SignInOpener(), SignUpOpener(), moveToFavorites(), PointsBlock(), toggle(), start(), AuthOpener() (+25 more)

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
Nodes (49): req(), OccasionContent, Text, accessoryOptionSchema, Collection, collectionSchema, comfortSchema, CompareRequest (+41 more)

### Community 15 - "complete-profile-step.tsx"
Cohesion: 0.05
Nodes (44): AccountInfo(), patch(), saveAccount(), savePersonal(), fmtDob(), fmtRx(), STEPS, push (+36 more)

### Community 16 - "Product domain type"
Cohesion: 0.13
Nodes (17): Planned file structure (app/, lib/, content/, features/cart/, components/, tests/), Global constraints (Node 20+, TS strict, no hardcoded strings, no raw gtag, no data-fetching in ui/commerce components), Vivimoon Storefront Baseline Implementation Plan, Task 1: Scaffold project & tooling, Task 2: Testing setup (Vitest + RTL), Task 3: Utilities (cn, formatPrice), Task 4: Domain types, Task 5: Mock content (+9 more)

### Community 17 - "lens-facets.ts"
Cohesion: 0.11
Nodes (30): FacetBrowser(), VALUE_GAP, VALUE_TEXT, Swatches(), valueLabel(), MobileNav(), ROW_TRIGGER, SUB_TRIGGER (+22 more)

### Community 18 - "i18n seam (locale-prefixed routes, getDictionary)"
Cohesion: 0.13
Nodes (16): Task 7: i18n seam (config, dictionaries, middleware), Task 8: Analytics seam (GA4), Analytics seam (GA4 via typed track() wrapper), GA4 ecommerce events (view_item_list, select_item, view_item, add_to_cart, remove_from_cart, view_cart, begin_checkout, purchase), getDictionary(locale) function, @next/third-parties GoogleAnalytics component, Rationale for lightweight custom i18n over next-intl, i18n seam (locale-prefixed routes, getDictionary) (+8 more)

### Community 19 - "support/page.tsx"
Cohesion: 0.16
Nodes (16): FaqAccordion(), FaqAnswer, entries, PolicyId, TOPIC_ICONS, BeginnerFaq(), ProductReassurance(), SearchForm() (+8 more)

### Community 20 - "Coolmate.me Feature & Structure Analysis"
Cohesion: 0.12
Nodes (16): Screen-reader-only accessible text investment, Announcement bar (Coolmate), Blog / content-marketing hub, Care & Share CSR program, Community Threads (UGC/community hub), Cookie consent banner + preference center, CXP by Coolmate (custom-print sub-brand), Footer (contact, link columns, address, certifications) (+8 more)

### Community 21 - "auth-popup.stories.tsx"
Cohesion: 0.06
Nodes (35): DefaultDesktop, DefaultMobile, defaultState, dict, filled(), FilledDesktop, FilledMobile, harness (+27 more)

### Community 22 - "article-page.test.tsx"
Cohesion: 0.18
Nodes (15): matchCount(), renderArticle(), ArticlePage(), readingThemeSchema, countReadingTheme(), READING_THEME_ENTRIES, readingThemeDestination, readingThemeEntry (+7 more)

### Community 23 - "sign-up-step.tsx"
Cohesion: 0.09
Nodes (52): DialogHeader(), DialogTitle(), FieldGroup(), Input(), PasswordInput(), AuthPopupFrame(), onOpenChange(), Props (+44 more)

### Community 24 - "Two-tier component architecture (ui/ vs commerce/)"
Cohesion: 0.25
Nodes (8): CartLineItem component, CategoryGrid component, CollectionCarousel component, Two-tier component architecture (ui/ vs commerce/), ProductGallery component, RatingStars component, ReviewsList component (read-only), SpecTable component

### Community 25 - "Product Detail Page (PDP) structure"
Cohesion: 0.20
Nodes (10): Color variants as distinct URLs (?color=slug) for SEO/deep-linking, CoolClub loyalty program + CoolCash currency, Fabric-technology brand system (cross-cutting taxonomy: CoolDry, CoolSoft, CoolRib, CoolFlex, ZeroMark), Fit-feedback histogram (Tight/True-to-size/Loose) in reviews, Product Detail Page (PDP) structure, Task 16: PDP components (Gallery, VariantSelector, SpecTable, ReviewsList), Task 17: PDP page + Add-to-cart, Variant domain type (+2 more)

### Community 26 - "product/[slug]/page.tsx"
Cohesion: 0.12
Nodes (25): ADR-0018, ADR-0002, QuizPage(), renderFaq(), parseTopic(), SupportFaqPage(), ADR-0019, CollectionCarousel() (+17 more)

### Community 27 - "guide.test.tsx"
Cohesion: 0.21
Nodes (9): renderHome(), ADR-0033, renderGuide(), ADR-0022, CONTACT_CHANNELS, segmentsOf(), pathSegments(), resolveRoute() (+1 more)

### Community 28 - "empty-titled-pages.test.tsx"
Cohesion: 0.08
Nodes (25): { Page, generateMetadata }, { Page, generateMetadata }, { Page, generateMetadata }, { Page, generateMetadata }, { Page, generateMetadata }, ADR-0032, { Page, generateMetadata }, { Page, generateMetadata } (+17 more)

### Community 29 - "account/mock.ts"
Cohesion: 0.07
Nodes (17): ADDRESS, jar, jar, addresses, Account, AddressError, addressStore, favoriteStore (+9 more)

### Community 30 - "Vivimoon Storefront Baseline Design Spec"
Cohesion: 0.24
Nodes (11): Gender filter toggle (in-place homepage filtering), Hero banner carousel (7 slides), Homepage structure (hero carousel, promo tiles, category grid), Product card component (hover-swap, swatches, badges, price), Themed collection sections with product carousels, Build sequence (13 high-level steps), Baseline goals (demoable bilingual storefront, clean seams, prop-driven components), Explicit non-goals (Rx upload, loyalty, real payment, real DB, auth, deferred with seams) (+3 more)

### Community 31 - "cart-store.ts"
Cohesion: 0.07
Nodes (32): fillRequiredFields(), ORDER_RESPONSE, renderCheckoutPage(), renderCheckoutPage(), makeLine(), renderSuccessPage(), seedLastOrder(), cartCount() (+24 more)

### Community 32 - "Placeholder/Empty Image Asset"
Cohesion: 0.25
Nodes (8): Cat Colored (blank placeholder image), Cat Product Imagery (implied by filename), Placeholder/Empty Image Asset, Breeze Daily 1 (Placeholder Image), Placeholder Product Image, Breeze Daily Product Line, Breeze Daily 2 (Blank Placeholder Image), Mystic Daily Product Image (Placeholder)

### Community 33 - "Cart (CartProvider context+reducer, localStorage persistence)"
Cohesion: 0.25
Nodes (9): Cart page (/cart route), Task 10: shadcn/ui primitives, Task 11: Commerce primitives (PriceTag, RatingStars, ProductCard), Task 12: Carousels & CategoryGrid, Task 9: Cart feature (reducer, storage, context, hook), Cart (CartProvider context+reducer, localStorage persistence), CartProvider, HeroCarousel component (+1 more)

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
Cohesion: 0.04
Nodes (39): jar, VALID, GET(), jar, ADR-0022, mockCatalog, resetMockReviewsState(), ADR-0028 (+31 more)

### Community 38 - "Aqua Daily 2 (Placeholder Image)"
Cohesion: 0.50
Nodes (4): Aqua Daily 1 (placeholder image), Aqua Daily 2 (Placeholder Image), Blank Placeholder Graphic, Aqua Daily Product Line

### Community 39 - "Torica Biweekly Product Image (Blank Placeholder)"
Cohesion: 0.50
Nodes (4): Torica Biweekly Product Image (Blank Placeholder), Biweekly Variant/Frequency Concept, Empty/Unrendered Placeholder Asset, Torica Product Line

### Community 40 - "hazel-monthly-1.jpg (blank placeholder image)"
Cohesion: 0.67
Nodes (3): hazel-monthly-1.jpg (blank placeholder image), Hazel Monthly Product (inferred subscription/monthly product line), Placeholder / Blank Image Concept

### Community 41 - "separator.tsx"
Cohesion: 0.40
Nodes (4): Separator(), Desktop, meta, Story

### Community 42 - "Triage"
Cohesion: 0.06
Nodes (29): Bad agent brief, Behavioral, not procedural, Complete acceptance criteria, Durability over precision, Examples, Explicit scope boundaries, Good agent brief (bug), Good agent brief (enhancement) (+21 more)

### Community 46 - "source-files.ts"
Cohesion: 0.08
Nodes (26): nextConfig, ADR-0016, ADR-0014, CONVERTED, TOKENS, handlers, ADR-0028, containsJsx() (+18 more)

### Community 61 - "M1 Foundation — progress ledger"
Cohesion: 0.22
Nodes (8): M1 Foundation — progress ledger, M2 Task 11 — Guest → member cart merge (2026-09-02), M2 Task 12 — Buy Now (2026-09-02), M2 Task 13 — M2 verification (2026-09-02), M2 Task 5 — RxSelector and Rx-aware add-to-cart (2026-08-31), M2 Task 6 — Server-owned pricing and auto-voucher (2026-08-31), M2 Task 7 — Cart page renders server prices (2026-08-31), M4 Task 9 — M4 verification (2026-09-05)

### Community 62 - "Issue tracker: GitHub"
Cohesion: 0.29
Nodes (6): Conventions, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 63 - "schemas/orders.ts"
Cohesion: 0.04
Nodes (49): actionRequestSchema, GET(), ADR-0022, ADDRESS, BASELINE_LINES, jar, RX, ADR-0012 (+41 more)

### Community 64 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 65 - "dictionaries.ts"
Cohesion: 0.13
Nodes (16): CarouselNav(), ComfortHighlight(), ComparisonDialog(), ADR-0022, PriceTag(), ProductCard(), product, ReviewSourceBadge() (+8 more)

### Community 66 - "products/search.ts"
Cohesion: 0.15
Nodes (14): api, field(), found, popularSearches, makeupStyleSchema, replacementScheduleSchema, MATERIAL_VALUES, CATEGORIES (+6 more)

### Community 68 - "mini-cart.tsx"
Cohesion: 0.12
Nodes (23): FavoritesGrid(), addToCart(), add, push, CheckoutView(), placedOrderPath(), BundleOffer(), ADR-0003 (+15 more)

### Community 69 - "cn"
Cohesion: 0.05
Nodes (56): CheckRow(), Chip(), AspectRatio(), Desktop, meta, Story, BreadcrumbEllipsis(), Card() (+48 more)

### Community 70 - "quiz-card.tsx"
Cohesion: 0.23
Nodes (14): QuizFlow(), goNext(), noSubscribe(), QuizCard(), quizResultsHref(), QuizStartLink(), savedQuizAnswers(), saveQuizAnswers() (+6 more)

### Community 71 - "success/page.tsx"
Cohesion: 0.06
Nodes (37): metadata, ADR-0002, ADR-0022, QrLine, dict, LINES, PLACED, push (+29 more)

### Community 72 - "getDictionary"
Cohesion: 0.10
Nodes (40): AboutPage(), AddressesPage(), FavoritesPage(), formatDate(), LoyaltyPage(), renderPage(), selfFetch, OrderDetailPage() (+32 more)

### Community 73 - "footer.tsx"
Cohesion: 0.12
Nodes (19): CONTACT, Footer(), SOCIAL, Desktop, Frame(), meta, Mobile, Story (+11 more)

### Community 74 - "spec-table.tsx"
Cohesion: 0.38
Nodes (5): SpecTable(), baseSpecs, dict, ADR-0011, ProductSpecs

### Community 75 - "Process"
Cohesion: 0.15
Nodes (12): 1. Gather context, 2. Explore the codebase (optional), 3. Draft vertical slices, 4. Quiz the user, 5. Publish the tickets to the configured tracker, Acceptance criteria, Blocked by, <NN>: <Ticket title> (+4 more)

### Community 76 - "Vivimoon M1 — Foundation Implementation Plan"
Cohesion: 0.11
Nodes (18): File Structure, Global Constraints, M1 Definition of Done, Task 10: Browser API client, session sync, and the sign-in / sign-up pages, Task 11: Forgot-password OTP flow, Task 12: Account resource and route handlers, Task 13: Account page, route guards, and M1 verification, Task 1: API config and response envelope (+10 more)

### Community 77 - "add-to-cart.tsx"
Cohesion: 0.07
Nodes (40): AddToCart(), ADR-0023, chipPower(), LensChips(), ADR-0012, PowerSelect(), formatLineSummary(), formatPower() (+32 more)

### Community 78 - "scripts"
Cohesion: 0.15
Nodes (13): scripts, build, build-storybook, dev, lint, start, storybook, test (+5 more)

### Community 79 - "en.ts"
Cohesion: 0.13
Nodes (12): definition, mockedApiRequest, push, items, ADR-0017, ADR-0023, ADR-0032, ADR-0033 (+4 more)

### Community 80 - "editorial/mock.ts"
Cohesion: 0.21
Nodes (13): Editorial, mockEditorial, searchable(), ArticleQuery, Topic, FaqQuery, filterFaqEntries(), searchable() (+5 more)

### Community 81 - "pricing/mock.ts"
Cohesion: 0.09
Nodes (24): bestVoucher(), chosenVoucher(), mockPricing, Pricing, BASELINE_LINES, SINGLE, ADR-0012, ADR-0023 (+16 more)

### Community 82 - "cart/page.test.tsx"
Cohesion: 0.11
Nodes (14): lens(), makeLine(), mockedApiRequest, push, realPricing(), renderCartPage(), renderWithStaleLine(), track (+6 more)

### Community 83 - "Vivimoon M4 — Discovery Implementation Plan"
Cohesion: 0.13
Nodes (15): File Structure, Global Constraints, M4 Definition of Done, Scope note: the §6/§10 eyeEnlargement conflict, Task 1: Mirrored reviews — source badge, Task 2: Comparison — eye-enlargement banding, schemas, discovery resource, Task 3: Comparison — store, toggle, persistent tray, Task 4: Comparison — matrix Dialog (+7 more)

### Community 84 - "fill.ts"
Cohesion: 0.14
Nodes (17): HelpfulButton(), Vote, QuickAdd(), QuickAddBody(), steps, RatingStars(), ReviewCard(), SUB_RATINGS (+9 more)

### Community 89 - "auth.ts"
Cohesion: 0.10
Nodes (24): accountPatchSchema, appleLoginSchema, googleLoginSchema, identifierSchema, loginSchema, otpChallengeSchema, otpChannelSchema, otpPurposeSchema (+16 more)

### Community 90 - "products/page.tsx"
Cohesion: 0.08
Nodes (25): BRAND_STORY_IMAGES, TV_THUMBS, ArticleCard, ArticleCards(), BrandStory(), BrandStoryImage, CategoryGrid(), COLUMN_CLASSES (+17 more)

### Community 92 - "mega-nav.test.tsx"
Cohesion: 0.12
Nodes (23): currentSection(), MegaNav(), MORE_ROOTS, PANEL_ALIGN, NAV, openProducts(), pathname, productsLink() (+15 more)

### Community 93 - "account-menu.stories.tsx"
Cohesion: 0.08
Nodes (21): dict, LoadingDesktop, LoadingMobile, meta, MOCK, ReadFailedDesktop, ReadFailedMobile, Story (+13 more)

### Community 94 - "quiz-scoring.ts"
Cohesion: 0.16
Nodes (14): PRICE_PRESETS, QuizQuestion, accumulateWeights(), productTags(), QUIZ_MATCH_SHARE, quizMatches(), scoreQuiz(), SINGLE_VALUED (+6 more)

### Community 96 - "to-spec/SKILL.md"
Cohesion: 0.22
Nodes (8): Further Notes, Implementation Decisions, Out of Scope, Problem Statement, Process, Solution, Testing Decisions, User Stories

### Community 100 - "variant-selector.tsx"
Cohesion: 0.26
Nodes (8): resolveVariant(), coloredProduct, colorlessProduct, dict, VariantSelector(), selectColor(), Variant, distinctColorVariants()

### Community 101 - "5. Migration Strategy"
Cohesion: 0.33
Nodes (6): 5. Migration Strategy, Adapting drift, Conformance suite, Cutover order, Per-resource cutover, Runtime validation

### Community 104 - "collection-filters.tsx"
Cohesion: 0.05
Nodes (67): dict, push, ActiveFilters(), ClearRxFilter(), CollectionFilters(), CollectionFiltersSheet(), CollectionImageView(), CollectionLoadMore() (+59 more)

### Community 109 - "newsletter/route.ts"
Cohesion: 0.25
Nodes (9): POST(), post(), newsletter, mockNewsletter, Newsletter, SubscribeRequest, subscribeRequestSchema, SubscriptionAck (+1 more)

### Community 110 - "1. Overview"
Cohesion: 0.50
Nodes (4): 1. Overview, Baseline non-goals now in scope, Goals, Non-goals

### Community 111 - "cn.ts"
Cohesion: 0.16
Nodes (16): LeadArticle(), OrderActions(), HistoryLine, OrderHistoryCard(), ADR-0012, OrderLineReview(), TONE, ADR-0012 (+8 more)

### Community 112 - "3. Architecture — the proxy seam"
Cohesion: 0.67
Nodes (3): 3. Architecture — the proxy seam, Configuration, Resource layout

### Community 113 - "lens-entries.ts"
Cohesion: 0.16
Nodes (17): ProductsHomePage(), parseProductQueryLoose(), DURATION_COLLECTION, DURATION_TILES, DurationTile, durationTileHref(), DurationTileId, followTile() (+9 more)

### Community 114 - "checkout-guest-member.test.tsx"
Cohesion: 0.15
Nodes (10): api(), HOME, json(), NEW, OFFICE, ORDER, PRICED, push (+2 more)

### Community 115 - "payments.ts"
Cohesion: 0.09
Nodes (23): ICONS, PaymentMethodPicker(), dict, ADR-0025, payments, mockPayments, PaymentError, Payments (+15 more)

### Community 116 - "schemas/loyalty.ts"
Cohesion: 0.10
Nodes (20): jar, minSpend, Badges, meta, names, Story, Tags, tagIcon (+12 more)

### Community 117 - "forgot-password-step.stories.tsx"
Cohesion: 0.09
Nodes (19): confirmPassword(), dict, forgotDefault, ForgotPasswordDesktop, ForgotPasswordMobile, harness, meta, MismatchDesktop (+11 more)

### Community 118 - "Vivimoon.vn — Live Site Data-Model Audit"
Cohesion: 0.40
Nodes (4): 1. Site structure, 2. Product detail page — data fields observed, 3. Open question — not acted on, Vivimoon.vn — Live Site Data-Model Audit

### Community 119 - "review-media-field.tsx"
Cohesion: 0.15
Nodes (14): ACCEPT, Kind, kindOf(), MediaDict, MediaState, ReviewMediaField(), add(), remove() (+6 more)

### Community 120 - "reviews-list.test.tsx"
Cohesion: 0.15
Nodes (12): ReviewsList(), base, fetchMock, reviews, useViewerReviews(), filterReviews(), reviewStats(), shortName() (+4 more)

### Community 121 - "What the frontend expects of the backend"
Cohesion: 0.11
Nodes (18): About page, Account pages, Cart and checkout, Knowledge and support, Looking an order up, Loyalty Lookup, Open questions for the backend, Placing an order (+10 more)

### Community 122 - "account-shell.test.tsx"
Cohesion: 0.15
Nodes (14): AccountShell(), AccountShellDict, nav, selfFetch, shell(), USER, AccountSignIn(), AccountMenuPanel() (+6 more)

### Community 123 - "schemas/support.ts"
Cohesion: 0.13
Nodes (14): faqEntries, ADR-0019, FaqEntry, faqEntrySchema, guideFeedbackSchema, guideSchema, GuideStep, guideStepSchema (+6 more)

### Community 124 - "loyalty/mock.ts"
Cohesion: 0.11
Nodes (20): loyaltyHistory, memberSpend, announced, earnedBy(), entry(), held, Loyalty, memberFor() (+12 more)

### Community 125 - "mobile-nav.stories.tsx"
Cohesion: 0.17
Nodes (11): AccessoriesOpen, ColourOpen, DiameterOpen, dict, ExpiryOpen, line, meta, Open (+3 more)

### Community 126 - "lens-viewer.tsx"
Cohesion: 0.14
Nodes (11): LensViewer(), Slide, Tab, TABS, gallery, tones, videos, ViewerVideo (+3 more)

### Community 129 - "homePath"
Cohesion: 0.20
Nodes (14): expectHome(), LocaleError(), LocaleNotFound(), RootNotFound(), BoundaryStrings, BoundaryStringsContext, BoundaryStringsProvider(), useBoundaryStrings() (+6 more)

### Community 130 - "[locale]/layout.tsx"
Cohesion: 0.12
Nodes (13): LocaleLayout(), nav, renderAt(), shell, { stub }, AuthPopup(), DefaultDesktop, DefaultMobile (+5 more)

### Community 131 - "sheet.tsx"
Cohesion: 0.22
Nodes (10): Sheet(), SheetContent(), SheetDescription(), SheetHeader(), SheetOverlay(), SheetTitle(), SheetTrigger(), meta (+2 more)

### Community 132 - "catalog/index.ts"
Cohesion: 0.07
Nodes (24): GET(), GET(), GET(), get(), GET(), Ctx, DELETE(), POST() (+16 more)

### Community 136 - "compare-store.ts"
Cohesion: 0.07
Nodes (25): mightyWings, utmAvo, metadata, CompareToggle(), ComparisonTray(), mockedApiRequest, CartHydrator(), CompareHydrator() (+17 more)

### Community 137 - "package.json"
Cohesion: 0.50
Nodes (3): name, private, version

### Community 139 - "Guest orders earn Held Points, credited when an account verifies the phone"
Cohesion: 0.50
Nodes (3): Amendment (December 2026, ADR-0038), Consequences, Guest orders earn Held Points, credited when an account verifies the phone

### Community 140 - "rx.ts"
Cohesion: 0.06
Nodes (41): dict, line, lineWithRx, rx, AXIS_STEPS, DEFAULT_RX_RANGE, defaultRxSchema, defaultSphSchema (+33 more)

### Community 141 - "mock/index.ts"
Cohesion: 0.10
Nodes (18): accessories, collections, favorites, HOME_ADDRESS, OFFICE_ADDRESS, orders, ADR-0026, products (+10 more)

### Community 142 - "discovery/mock.ts"
Cohesion: 0.24
Nodes (8): Discovery, DiscoveryError, mockDiscovery, toComparisonRow(), EYE_ENLARGEMENT_BANDS, eyeEnlargementBand, ADR-0005, ADR-0011

### Community 143 - "discovery.ts"
Cohesion: 0.13
Nodes (14): QuizAnswer, quizAnswerSchema, quizDefinitionSchema, QuizOption, quizOptionSchema, quizQuestionSchema, QuizSubmitRequest, quizSubmitRequestSchema (+6 more)

### Community 149 - "heart.stories.tsx"
Cohesion: 0.25
Nodes (6): Heart(), sizes, Big, meta, Small, Story

### Community 152 - "catalog/mock.ts"
Cohesion: 0.10
Nodes (22): applies(), Catalog, FacetCounts, FacetDef, FacetKey, HelpfulVoteResult, helpfulVotes, inPriceRange() (+14 more)

### Community 153 - "foundations.stories.tsx"
Cohesion: 0.17
Nodes (9): bodies, colors, ColorTokens, EffectStyles, meta, shadows, Story, TextStyles (+1 more)

### Community 154 - "header.stories.tsx"
Cohesion: 0.12
Nodes (16): at(), Desktop, DesktopWithCount, dict, line, Lookup, meta, Mobile (+8 more)

### Community 155 - "wayfinder/SKILL.md"
Cohesion: 0.17
Nodes (11): Chart the map, Fog of war, Invocation, Out of scope, Plan, don't do, Refer by name, The Map, The map body (+3 more)

### Community 157 - "success-view.tsx"
Cohesion: 0.08
Nodes (30): mmss(), QrTransferView(), confirmationLine(), FirstWearReads(), LastOrder, SuccessView(), ADR-0021, ADR-0022 (+22 more)

### Community 160 - "site-shell.tsx"
Cohesion: 0.17
Nodes (10): AnnouncementBar(), Desktop, meta, Mobile, Story, showsSiteChrome(), SiteChrome(), ADR-0034 (+2 more)

### Community 161 - "articles/page.tsx"
Cohesion: 0.08
Nodes (30): renderIndex(), ArticlesPage(), readSort(), readTheme(), GuidePage(), MakeupLookCard, MakeupLooks(), cards (+22 more)

### Community 162 - "account-menu.tsx"
Cohesion: 0.17
Nodes (13): SheetClose(), AccountMenuReads, MOBILE_TRACK, PanelProps, TierCard(), trackOffset(), ADR-0028, announce() (+5 more)

### Community 164 - "review-form.test.tsx"
Cohesion: 0.13
Nodes (6): ReviewForm(), handleSubmit(), body(), dict, FakeXHR, fillValid()

### Community 165 - "bundle-offer.test.tsx"
Cohesion: 0.13
Nodes (10): bundleAccessories, dict, mockedApiRequest, singleLens, dict, mockedApiRequest, sandkiss(), UsePricedCartResult (+2 more)

### Community 166 - "badge.tsx"
Cohesion: 0.38
Nodes (5): Badge(), badgeVariants, Desktop, meta, Story

### Community 167 - "site-shell.stories.tsx"
Cohesion: 0.13
Nodes (12): Desktop, DesktopInSection, dict, home, HomeDesktop, HomeMobile, inSection, line (+4 more)

### Community 168 - "signed-out.test.tsx"
Cohesion: 0.17
Nodes (9): AccountLayout(), ACCOUNT_DIR, ADDRESSES, nav, Page, renderAccount(), selfFetch, ADR-0030 (+1 more)

### Community 169 - "guard-bash.mjs"
Cohesion: 0.26
Nodes (10): checkGit(), checkRm(), denial(), GIT(), PREFIXES, resolveDir(), segments(), SHELLS (+2 more)

### Community 170 - "toast-store.ts"
Cohesion: 0.10
Nodes (25): Desktop, meta, Mobile, Story, Toast(), toastRole, ToastTone, toastTones (+17 more)

### Community 171 - "fill"
Cohesion: 0.11
Nodes (29): CartView(), ADR-0003, ADR-0012, OrderInfo(), CartLineItem(), Card, CartUpsell(), OrderSummary() (+21 more)

### Community 172 - "use-comparison.test.ts"
Cohesion: 0.24
Nodes (5): matrix, mockedApiRequest, useComparisonMatrix(), UseComparisonMatrixResult, ComparisonMatrix

### Community 173 - "sign-out.test.tsx"
Cohesion: 0.22
Nodes (9): askToSignOut(), expectNothingChanged(), fail(), LINE, nav, network(), PLACES, signedOut() (+1 more)

### Community 175 - "order-detail-view.test.tsx"
Cohesion: 0.22
Nodes (6): dict, push, refresh, renderView(), ORDER_STATUSES, OrderStatus

### Community 176 - "price/route.ts"
Cohesion: 0.12
Nodes (11): BASELINE_LINES, jar, SINGLE, ADR-0023, BASELINE_LINES, RX, ADR-0012, pricing (+3 more)

### Community 177 - "welcome-step.stories.tsx"
Cohesion: 0.06
Nodes (29): dict, meta, plain, PlainDesktop, PlainMobile, Story, WELCOME, withConditions (+21 more)

### Community 178 - "cookie.ts"
Cohesion: 0.06
Nodes (21): jar, jar, params(), post(), ADDRESS, jar, LINES, RX (+13 more)

### Community 179 - "order-history-card.test.tsx"
Cohesion: 0.24
Nodes (8): dict, line(), order(), product(), push, refresh, renderCard(), RX

### Community 180 - "power-chip.tsx"
Cohesion: 0.33
Nodes (5): PowerChip(), Desktop, meta, Story, ADR-0027

### Community 181 - "nav-destinations.test.ts"
Cohesion: 0.48
Nodes (6): footerLinks(), footerHrefs(), hrefsFor(), hrefsOf(), navHrefs(), routeSegments()

### Community 182 - "apiRequest"
Cohesion: 0.07
Nodes (24): AddressDict, AddressesManager(), AddressForm(), EMPTY_FORM, FormState, NON_DEFAULT, toFormState(), remove() (+16 more)

### Community 183 - "Task 13: Layout chrome (AnnouncementBar, Header, MegaNav, LocaleSwitcher, Footer)"
Cohesion: 0.29
Nodes (7): Multi-language/locale switcher (topbar), Utility topbar (Coolmate), Task 13: Layout chrome (AnnouncementBar, Header, MegaNav, LocaleSwitcher, Footer), Task 14: Home page, Task 15: Collection listing page + filters, LocaleSwitcher component, ProductGrid component (with filter sidebar)

### Community 185 - "quantity-stepper.stories.tsx"
Cohesion: 0.29
Nodes (5): Desktop, meta, Mobile, props, Story

### Community 186 - "checkout-price-preview.test.tsx"
Cohesion: 0.40
Nodes (4): fetchRoutingTo(), json(), PRICED_RESPONSE, renderCheckoutPage()

### Community 198 - "code-step.tsx"
Cohesion: 0.07
Nodes (31): OtpBox(), Desktop, meta, Story, CodeStep(), resend(), run(), verify() (+23 more)

### Community 199 - "address-cards.tsx"
Cohesion: 0.27
Nodes (6): AddressCards(), RadioCard(), Radio(), Desktop, meta, Story

### Community 200 - "product-tag.tsx"
Cohesion: 0.38
Nodes (5): ProductTag(), productTagVariants, meta, Story, Tags

### Community 201 - "checkout-view.tsx"
Cohesion: 0.12
Nodes (17): ADDRESS_FIELDS, FieldName, ADR-0012, ADR-0022, ADR-0024, ADR-0025, ARRIVAL_FORMAT, arrivalDate() (+9 more)

### Community 202 - "Task 18: Cart page + line item + order summary"
Cohesion: 0.33
Nodes (6): Task 18: Cart page + line item + order summary, Task 19: Checkout + success (stubbed payment), Task 20: Final verification (responsive, a11y, build, tests), OrderSummary component, Pages table (Home, Collection, PDP, Cart, Checkout, Checkout success), Testing strategy (Vitest unit + RTL component tests)

### Community 203 - "skeleton.tsx"
Cohesion: 0.40
Nodes (4): Skeleton(), Desktop, meta, Story

### Community 204 - "collection/[slug]/page.tsx"
Cohesion: 0.09
Nodes (32): CollectionPage(), resolveTitle(), OccasionHeader(), ProductGrid(), QuizTopPick(), readRecent(), SearchBox(), remember() (+24 more)

### Community 205 - "favorite-button.test.tsx"
Cohesion: 0.06
Nodes (20): FavoriteButton(), toggle(), fetchMock, heart(), MEMBER, push, refresh, renderHeart() (+12 more)

### Community 207 - "Reference"
Cohesion: 0.40
Nodes (4): Files, Implementation vs Review, Reference, Steps

### Community 210 - "IMPLEMENTER.md"
Cohesion: 0.40
Nodes (3): Implementer brief, Your own ports, Steps

### Community 212 - "Coding standards"
Cohesion: 0.18
Nodes (10): Coding standards, Copy and i18n, Data and seams, Derived values, Money and cart, Stories, Testing, TypeScript and schemas (+2 more)

### Community 214 - "button.stories.tsx"
Cohesion: 0.15
Nodes (10): buttonTones, Disabled, DisabledMobile, LinkAndIcons, LinkAndIconsMobile, meta, Section, Story (+2 more)

### Community 215 - "list-id.ts"
Cohesion: 0.36
Nodes (6): collectionListId(), MEMBERSHIP_FILTERS, normalizeColors(), COLLECTION_COLORS, idFor(), ProductQuery

### Community 218 - "useSessionStore"
Cohesion: 0.11
Nodes (19): CART_BADGE_HANDLE, CART_ICON_HANDLE, Header(), nav, AccountMenu(), Answers, nav, network() (+11 more)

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
- **1351 isolated node(s):** `PREFIXES`, `SHELLS`, `npx`, `config`, `preview` (+1346 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **70 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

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