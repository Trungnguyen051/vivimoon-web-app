# Graph Report - refresh-graph  (2026-12-27)

## Corpus Check
- 578 files · ~692,252 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 2961 nodes · 9081 edges · 198 communities (135 shown, 63 thin omitted)
- Extraction: 100% EXTRACTED · 0% INFERRED · 0% AMBIGUOUS · INFERRED: 40 edges (avg confidence: 0.85)
- Token cost: 0 input · 0 output

## Graph Freshness
- Built from commit: `cc85f937`
- Run `git rev-parse HEAD` and compare to check if the graph is stale.
- Run `graphify update .` after code changes (no API cost).

## Community Hubs (Navigation)
- products/page.tsx
- tap-pages.mjs
- getDictionary
- Locale
- listing-frame.tsx
- auth.ts
- catalog/mock.ts
- cancel-order-dialog.tsx
- checkout-view.tsx
- apiOk
- dictionaries.ts
- i18n/config.ts
- articles/(list)/page.tsx
- discovery.ts
- forgot-password-step.tsx
- page-transition.tsx
- loyalty-view.tsx
- catalog.ts
- add-to-cart.tsx
- cn
- collection-filters.tsx
- apiRequest
- address-book.tsx
- product/[slug]/page.tsx
- listing-url.ts
- loyalty/mock.ts
- complete-profile-step.tsx
- dependencies
- search.ts
- devDependencies
- api/config.ts
- orders/mock.ts
- account.ts
- editorial.ts
- compilerOptions
- route-helpers.ts
- cn.ts
- rx.ts
- page-metadata.ts
- account-menu.tsx
- schemas/orders.ts
- response.ts
- analytics.ts
- search-panel.tsx
- footer.tsx
- en.ts
- remember-search.tsx
- payments.ts
- cart.ts
- handlers.ts
- collection/[slug]/page.tsx
- The owner's rules for a build
- cart-line-item.tsx
- default-rx.ts
- pricing/mock.ts
- facet-browser.tsx
- components.json
- qr-transfer-view.tsx
- display-status.ts
- toast.tsx
- schemas/support.ts
- What the frontend expects of the backend
- cart-store.ts
- success-view.tsx
- guard-bash.mjs
- mobile-nav.tsx
- sign-up-step.tsx
- radio-group.tsx
- mega-nav.tsx
- schemas/loyalty.ts
- vouchers/mock.ts
- preview.tsx
- account-loading.tsx
- opener.ts
- lockedLine
- guides/[slug]/page.tsx
- support/mock.ts
- select.tsx
- account-shell.tsx
- plp-card.ts
- header.tsx
- editorial/mock.ts
- mock/index.ts
- Coolmate.me — Feature & Structure Analysis
- .storybook/vitest.setup.ts
- homePath
- quiz-card.tsx
- code-step.tsx
- scripts
- result-blocks.tsx
- shipping/mock.ts
- newsletter/route.ts
- payment/route.ts
- account/layout.tsx
- about-view.tsx
- Coding standards
- page-numbers.tsx
- checkout.ts
- mockServiceWorker.js
- consent.ts
- emptyTitledPage
- product/[slug]/layout.tsx
- Agent skills
- read-loyalty.ts
- cookie.ts
- locations/index.ts
- support/page.tsx
- Issue tracker: GitHub
- package.json
- NoopObserver
- drawer-play.ts
- mock/orders.ts
- 0037-the-product-page-shows-what-figma-draws-one-buy-box-serves-four-places.md
- 0018-article-product-strips-derive-from-reading-theme.md
- Domain Docs
- An order says which actions it allows, and the voucher wallet is the member's own
- Faults only an iPhone shows
- Vivimoon.vn — Live Site Data-Model Audit
- AGENTS.md
- Order lookup is by order code alone, shown inline
- Guest orders earn Held Points, credited when an account verifies the phone
- One product list; tiles and the quiz are filters on it
- README.md
- Pages run full-bleed with 40px gutters; `PageContainer` no longer caps at `max-w-7xl`
- shadcn primitives move from Radix to Base UI across the whole of `components/ui`
- A Guide is a fixed-layout document, and not an Article
- The Support search box filters FAQ Entries; it is not storefront search
- A phone sign-up is not an account until its OTP is verified
- Cart Lines carry a Purchase Unit; a lens is priced per single lens
- Checkout offers QR transfer, cash on delivery and e-wallet; email becomes optional
- Guest orders join the account that verifies their phone
- Figma owns the look, the code owns behaviour
- Sign-in is a pop-up over the page, not a page
- Sign-in is by phone and password only, and the welcome steps belong to sign-up
- A sticky bar is the only action on cart and checkout; checkout holds no voucher or points control
- Spend counts toward a member tier, by Loyalty Phone; there are no points
- Vivimoon
- shadcn
- accept-pictures.test.sh
- ci-run.sh
- ci-run.test.sh
- suite-lock.test.sh
- 0001-proxy-seam-replaces-repository-interface.md
- 0002-server-components-self-fetch-mutable-state.md
- 0003-client-never-computes-money.md
- 0004-rx-schema-ships-cyl-axis-before-toric-ui.md
- 0006-guest-order-tracking-via-emailed-link.md
- 0007-payment-ui-branches-on-intent-shape.md
- 0008-cart-hydration-gate-flag.md
- 0009-session-tokens-signed-and-expiring.md
- 0010-product-line-excludes-correction-complexity.md
- 0012-unavailable-cart-lines-are-reported-not-dropped.md
- 0013-pages-own-their-width.md
- 0014-image-optimization-is-on.md
- 0017-expiry-is-shopper-facing-replacement-is-the-wire-name.md
- 0028-the-backend-owns-commerce-rules-the-mock-stands-in-for-it.md
- 0029-paths-stay-english-vietnamese-is-the-default-the-language-switch-is-hidden.md
- 0031-search-results-are-their-own-page.md
- 0033-home-is-a-splash-at-home-products-home-is-at-products.md
- 0034-one-site-shell-on-every-page-except-home.md
- 0040-money-is-written-with-the-dong-sign-through-one-formatter.md
- 0041-the-read-may-carry-optional-display-only-fields-a-frame-needs.md
- triage-labels.md
- google-analytics.md
- mock-catalog.md
- eslint.config.mjs
- eslint-config-next
- prettier
- prettier-plugin-tailwindcss
- shadcn
- @storybook/addon-a11y
- @storybook/nextjs-vite
- @tailwindcss/postcss
- @testing-library/user-event
- @types/react
- typescript
- @vitejs/plugin-react
- @vitest/browser
- @vitest/browser-playwright
- postcss.config.mjs
- accept-pictures.sh
- phone-server.sh
- suite-lock.sh
- main.ts
- vitest.config.mts

## God Nodes (most connected - your core abstractions)
1. `cn()` - 326 edges
2. `Dictionary` - 113 edges
3. `Locale` - 105 edges
4. `fill()` - 103 edges
5. `isLocale()` - 89 edges
6. `getDictionary()` - 80 edges
7. `apiOk()` - 78 edges
8. `buttonVariants` - 60 edges
9. `apiFail()` - 59 edges
10. `apiRequest()` - 57 edges

## Surprising Connections (you probably didn't know these)
- `Picture()` --calls--> `cn()`  [EXTRACTED]
  app/[locale]/about/about-view.tsx → lib/utils/cn.ts
- `Opening()` --calls--> `getDictionary()`  [EXTRACTED]
  app/[locale]/about/about-view.tsx → lib/i18n/dictionaries.ts
- `Block()` --calls--> `cn()`  [EXTRACTED]
  app/[locale]/search/result-blocks.tsx → lib/utils/cn.ts
- `GET()` --calls--> `apiOk()`  [EXTRACTED]
  app/api/collections/route.ts → lib/api/response.ts
- `GET()` --calls--> `apiOk()`  [EXTRACTED]
  app/api/quiz/route.ts → lib/api/response.ts

## Import Cycles
- 3-file cycle: `lib/api/resources/account/mock.ts -> lib/api/resources/auth/mock.ts -> lib/api/resources/orders/mock.ts -> lib/api/resources/account/mock.ts`

## Communities (198 total, 63 thin omitted)

### Community 0 - "products/page.tsx"
Cohesion: 0.05
Nodes (65): generateMetadata, BuyerPhotos(), CarouselDots(), pressArea(), TONES, CategoryGrid(), CategoryTile, LOOK (+57 more)

### Community 1 - "tap-pages.mjs"
Cohesion: 0.06
Nodes (54): LOCALES, MEMBER, PAGES, QUERIES, SAMPLES, startSite(), titleFault(), BROWSER_DRAWN (+46 more)

### Community 2 - "getDictionary"
Cohesion: 0.08
Nodes (43): AddressesPage(), AccountLayout(), OrderLayout(), generateMetadata(), OrderDetailPage(), readOrder(), generateMetadata, OrderHistoryPage() (+35 more)

### Community 3 - "Locale"
Cohesion: 0.09
Nodes (41): ProfileCard(), LoyaltyResult(), CartSummaryCard(), CartTotals(), CartTotalsSplit, FreeshipProgress(), KeywordRow(), looks (+33 more)

### Community 4 - "listing-frame.tsx"
Cohesion: 0.08
Nodes (45): Loading(), ActiveFilters(), CollectionFilters(), pageBoxHidden, PagePowerBox(), LISTING_GRID_CLASS, ListingFrame(), ListingViews() (+37 more)

### Community 5 - "auth.ts"
Cohesion: 0.05
Nodes (44): Auth, findByIdentifier(), identityKey(), LOCK_MS, loginTally, LOOKUP_TTL_MS, LookupRecord, lookups (+36 more)

### Community 6 - "catalog/mock.ts"
Cohesion: 0.07
Nodes (39): accessories, collections, filterGroups, listedOptions(), MockFilterGroup, MockFilterOption, money(), optionsOf() (+31 more)

### Community 7 - "cancel-order-dialog.tsx"
Cohesion: 0.10
Nodes (34): OrderDetail(), OrderCard(), CancelDict, CancelForm(), submit(), cancelOrder(), CancelOrderDialog(), cancelRequestOf() (+26 more)

### Community 8 - "checkout-view.tsx"
Cohesion: 0.09
Nodes (37): CartView(), ADR-0003, ADR-0012, CheckoutView(), FOCUS_ORDER, focusTarget(), placedOrderPath(), ADR-0012 (+29 more)

### Community 9 - "apiOk"
Cohesion: 0.14
Nodes (31): addressErrorResponse(), DELETE(), PATCH(), DELETE(), GET(), POST(), DELETE(), GET() (+23 more)

### Community 10 - "dictionaries.ts"
Cohesion: 0.10
Nodes (26): AddressCard(), AddressBookList(), addressLine(), JoinBanner(), LookVideo(), MakeupLookCard, MakeupLooks(), BADGE_TONE (+18 more)

### Community 11 - "i18n/config.ts"
Cohesion: 0.08
Nodes (32): AboutPage(), generateMetadata, Props, AccountIndexPage(), generateMetadata, dynamic, KnowledgeLayout(), ArticleLayout() (+24 more)

### Community 12 - "articles/(list)/page.tsx"
Cohesion: 0.09
Nodes (35): ListHead(), ArticlesPage(), generateMetadata, ADR-0032, ShowMore(), generateMetadata(), SearchPage(), SearchPageProps (+27 more)

### Community 13 - "discovery.ts"
Cohesion: 0.06
Nodes (37): brownTag, colorTiles, durationTiles, featuredLenses, heroSlides, makeupLooks, occasions, returnsBanner (+29 more)

### Community 14 - "forgot-password-step.tsx"
Cohesion: 0.11
Nodes (35): DialogDescription(), DialogHeader(), AuthPopup(), AuthPopupFrame(), onClose(), Props, ADR-0030, AUTH_STEPS (+27 more)

### Community 15 - "page-transition.tsx"
Cohesion: 0.12
Nodes (17): generateMetadata, Loading(), ArticleOutline(), EmptyTitledOutline(), GuideOutline(), KnowledgeOutline(), Paragraph(), PolicyOutline() (+9 more)

### Community 16 - "loyalty-view.tsx"
Cohesion: 0.10
Nodes (28): LoyaltyResultDict, LoyaltyDict, AddressFieldName, AddressFields, CheckoutFieldName, CheckoutFields, CheckoutFormSections(), ADR-0038 (+20 more)

### Community 17 - "catalog.ts"
Cohesion: 0.06
Nodes (33): LinePowers, ADR-0037, accessoryOptionSchema, accessorySchema, Collection, collectionSchema, comfortSchema, detailTextSchema (+25 more)

### Community 18 - "add-to-cart.tsx"
Cohesion: 0.09
Nodes (29): addedMessage(), AddToCart(), ADR-0023, PowerBox(), PowerChip(), ProductBuyBox(), QuantityStepper(), BuyBoxPlacement (+21 more)

### Community 19 - "cn"
Cohesion: 0.08
Nodes (29): AddressForm(), Alert(), AlertAction(), AlertTitle(), alertVariants, AspectRatio(), Badge(), badgeVariants (+21 more)

### Community 20 - "collection-filters.tsx"
Cohesion: 0.10
Nodes (28): AddressPowerBox(), CollectionFiltersSheet(), DefaultRxAutoApply(), FILTER_GROUPS, FilterControl, GROUP_LOOK, isNoPower(), NO_POWER (+20 more)

### Community 21 - "apiRequest"
Cohesion: 0.12
Nodes (27): AccountSignIn(), remove(), run(), save(), FavoriteButton(), toggle(), Header(), Refusal (+19 more)

### Community 22 - "address-book.tsx"
Cohesion: 0.10
Nodes (23): AddressesView(), AddressesViewProps, Editing, AddressBook(), AddressBookForm(), EMPTY, FIELDS, ADR-0038 (+15 more)

### Community 23 - "product/[slug]/page.tsx"
Cohesion: 0.15
Nodes (20): GuideLayout(), BeginnerFaq(), BodyBlocks(), BodyPicture(), ADR-0032, CardAccordion(), descriptionFromRead(), DescriptionText (+12 more)

### Community 24 - "listing-url.ts"
Cohesion: 0.14
Nodes (29): CollectionPage(), FilterChipList(), FilterGroupList(), withOptions(), collectionListId(), known(), FILTER_GROUP_IDS, FilterGroup (+21 more)

### Community 25 - "loyalty/mock.ts"
Cohesion: 0.10
Nodes (30): clubMoments, clubTestimonials, drawnTestimonials, ADR-0040, accountByPhone(), lookupTokenOpens(), addSpend(), announced (+22 more)

### Community 26 - "complete-profile-step.tsx"
Cohesion: 0.11
Nodes (27): AccountInfo(), cancel(), save(), changesOf(), checkForm(), FieldErrors, FormValues, Gender (+19 more)

### Community 27 - "dependencies"
Cohesion: 0.06
Nodes (31): @base-ui/react, class-variance-authority, clsx, embla-carousel-react, @hookform/resolvers, input-otp, next, dependencies (+23 more)

### Community 28 - "search.ts"
Cohesion: 0.09
Nodes (27): popularKeywords, mockSearch, Search, listingSortSchema, keywordsSchema, SEARCH_MAX_LENGTH, SEARCH_OPENING_LENSES, SEARCH_PAGE_SIZES (+19 more)

### Community 29 - "devDependencies"
Cohesion: 0.06
Nodes (31): eslint, jsdom, knip, msw, msw-storybook-addon, devDependencies, eslint, jsdom (+23 more)

### Community 30 - "api/config.ts"
Cohesion: 0.10
Nodes (21): POST(), ApiMode, DEPENDS_ON, rawMode(), readMode(), resolveMode(), ResourceName, RESOURCES (+13 more)

### Community 31 - "orders/mock.ts"
Cohesion: 0.08
Nodes (28): asListed(), expireStaleQr(), findByCarrierTrackingCode(), isPaid(), joinIn(), LOYALTY_CARD, loyaltyPhones, maskedRead() (+20 more)

### Community 32 - "account.ts"
Cohesion: 0.09
Nodes (19): GET(), POST(), Account, AddressError, addressStore, favoriteStore, mockAccount, mockAuth (+11 more)

### Community 33 - "editorial.ts"
Cohesion: 0.12
Nodes (21): ArticleCard(), ArticleRow(), KnowledgeArticleRow(), LeadArticle(), articles, ADR-0018, aboutPictureSchema, aboutPicturesSchema (+13 more)

### Community 34 - "compilerOptions"
Cohesion: 0.07
Nodes (28): dom, dom.iterable, esnext, **/*.mts, .next/dev/types/**/*.ts, next-env.d.ts, .next/types/**/*.ts, node_modules (+20 more)

### Community 35 - "route-helpers.ts"
Cohesion: 0.20
Nodes (18): POST(), POST(), POST(), ADR-0028, POST(), POST(), POST(), POST() (+10 more)

### Community 36 - "cn.ts"
Cohesion: 0.13
Nodes (19): OrderCardDict, orderCardDict(), OrdersView(), OrdersViewProps, ScrollAwayRow(), ADR-0038, useSaveCode(), save() (+11 more)

### Community 37 - "rx.ts"
Cohesion: 0.08
Nodes (24): AXIS_STEPS, DEFAULT_RX_RANGE, defaultRxPowers(), defaultSphSchema, lensPowerSchema, LensType, RX_LENS_TYPE, rxEyeSchema (+16 more)

### Community 38 - "page-metadata.ts"
Cohesion: 0.13
Nodes (19): generateMetadata(), LocaleLayout(), generateMetadata(), robots(), FIXED_PATHS, revalidate, sitemap(), defaultLocale (+11 more)

### Community 39 - "account-menu.tsx"
Cohesion: 0.12
Nodes (22): AccountShell(), rowList(), AccountMenuPanel(), rowList(), AccountMenuReads, MOBILE_TRACK, PanelProps, TierCard() (+14 more)

### Community 40 - "schemas/orders.ts"
Cohesion: 0.08
Nodes (25): CANCEL_NOTE_MAX, CANCEL_REASONS, CancelReason, CancelRequest, LoyaltyCard, loyaltyCardSchema, OrderAction, orderActionSchema (+17 more)

### Community 41 - "response.ts"
Cohesion: 0.12
Nodes (15): POST(), GET(), GET(), GET(), GET(), GET(), search, endSession() (+7 more)

### Community 42 - "analytics.ts"
Cohesion: 0.18
Nodes (21): contextOf(), enterPage(), firstReferrer(), gtag(), guarded(), measurementId(), Page, realAddress() (+13 more)

### Community 43 - "search-panel.tsx"
Cohesion: 0.15
Nodes (19): SearchHead(), PanelLinkProps, PopularKeywordChip(), bottomOf(), PanelContent(), SearchLink, SearchPanel(), leave() (+11 more)

### Community 44 - "footer.tsx"
Cohesion: 0.14
Nodes (18): ConsentBar(), ConsentLink(), CONTACT, Footer(), footerLinks(), SOCIAL, showsSiteChrome(), SiteChrome() (+10 more)

### Community 45 - "en.ts"
Cohesion: 0.12
Nodes (18): { Page, generateMetadata }, MENU_WORDS, productMenu, ReadingTheme, en, ADR-0017, ADR-0023, ADR-0032 (+10 more)

### Community 46 - "remember-search.tsx"
Cohesion: 0.17
Nodes (17): OpeningContent(), readRecentSearches(), RECENT_SEARCHES_KEY, RECENT_SEARCHES_MAX, withSearch(), writeRecentSearches(), counted, RememberSearch() (+9 more)

### Community 47 - "payments.ts"
Cohesion: 0.11
Nodes (17): payments, mockPayments, PaymentError, Payments, ADR-0025, intentMethodSchema, PaymentIntent, PaymentIntentRequest (+9 more)

### Community 48 - "cart.ts"
Cohesion: 0.09
Nodes (22): bundleTagSchema, cartStateSchema, freeShippingSchema, giftLineSchema, pricedCartSchema, priceLineInputSchema, shippingSelectionSchema, ADR-0003 (+14 more)

### Community 49 - "handlers.ts"
Cohesion: 0.14
Nodes (17): GET(), POST(), vouchers, mockVouchers, Vouchers, VoucherSaveError, voucherSaveSchema, parseWalletTab() (+9 more)

### Community 50 - "collection/[slug]/page.tsx"
Cohesion: 0.16
Nodes (15): FavoritesPage(), generateMetadata, CartPage(), generateMetadata, ListingLayout(), generateMetadata, Empty(), EmptyContent() (+7 more)

### Community 51 - "The owner's rules for a build"
Cohesion: 0.09
Nodes (16): Project note: where page data comes from, Project note: writing and baselining, Storybook answers the browser's requests with MSW, from the house mocks, The full suites run in CI, and pictures are compared only there, Figma, Questions for the owner, Subagents, The owner's rules for a build (+8 more)

### Community 52 - "cart-line-item.tsx"
Cohesion: 0.18
Nodes (18): LensSelects(), ADR-0012, formatLineSummary(), formatPower(), formatPowers(), LineDict, LineSummary(), power() (+10 more)

### Community 53 - "default-rx.ts"
Cohesion: 0.14
Nodes (15): CollectionCarousel(), ProductPageRecentlyViewed(), readRecentlyViewed(), RECENTLY_VIEWED_KEY, RECENTLY_VIEWED_MAX, recordViewed(), GUEST_RX_KEY, readGuestRx() (+7 more)

### Community 54 - "pricing/mock.ts"
Cohesion: 0.13
Nodes (18): bestVoucher(), chosenVoucher(), mockPricing, Pricing, ADR-0012, ADR-0023, validVouchers(), voucherApplies() (+10 more)

### Community 55 - "facet-browser.tsx"
Cohesion: 0.19
Nodes (18): ProductsHomePage(), FacetBrowser(), ADR-0036, VALUE_GAP, VALUE_TEXT, accessoriesPath(), menuGroupHref(), MenuValue (+10 more)

### Community 56 - "components.json"
Cohesion: 0.10
Nodes (20): aliases, components, hooks, lib, ui, utils, menuAccent, menuColor (+12 more)

### Community 57 - "qr-transfer-view.tsx"
Cohesion: 0.17
Nodes (15): CheckoutOrderLines(), OrderLinesPriced, mmss(), QrTransferView(), CartGiftRow(), CartLineItem(), lineTitle(), OrderItemRow() (+7 more)

### Community 58 - "display-status.ts"
Cohesion: 0.13
Nodes (16): LOOK, ADR-0039, OrderPlace, OrderStatusTimeline(), Step, stepsOf(), ADR-0039, DisplayStatus (+8 more)

### Community 59 - "toast.tsx"
Cohesion: 0.12
Nodes (17): createToastManager, Toast(), ToastClose(), ToastContent(), Toaster(), ToastList(), toastRole, ToastTitle() (+9 more)

### Community 60 - "schemas/support.ts"
Cohesion: 0.11
Nodes (17): faqEntries, localizedBlocksSchema, localizedBodySchema, localizedTextSchema, uniqueIds(), answerSchema, FaqEntry, faqEntrySchema (+9 more)

### Community 61 - "What the frontend expects of the backend"
Cohesion: 0.10
Nodes (19): About page, Account pages, Cart and checkout, Knowledge and support, Looking an order up, Loyalty Lookup, Open questions for the backend, Pictures and films (+11 more)

### Community 62 - "cart-store.ts"
Cohesion: 0.20
Nodes (16): cartCount(), cartReducer(), readPersistedLine(), ADR-0023, CART_STORAGE, CartStore, emptied(), mergeLines() (+8 more)

### Community 63 - "success-view.tsx"
Cohesion: 0.16
Nodes (15): FromSavedOrder(), onceMounted(), RINGED, SOCIALS, SuccessView(), SuccessWithoutOrder(), ADR-0038, ViewProps (+7 more)

### Community 64 - "guard-bash.mjs"
Cohesion: 0.19
Nodes (17): checkGh(), checkGit(), checkGraphify(), checkNpm(), checkNpx(), checkRm(), checkVitest(), denial() (+9 more)

### Community 65 - "mobile-nav.tsx"
Cohesion: 0.18
Nodes (14): ROW_TRIGGER, SUB_TRIGGER, VALUE_GAP, Accordion(), AccordionContent(), AccordionItem(), AccordionTrigger(), CloseButtonProps (+6 more)

### Community 66 - "sign-up-step.tsx"
Cohesion: 0.18
Nodes (13): NewsletterSignup(), Input(), PasswordInput(), afterDigit(), digitsOf(), PhoneInput(), Dict, Refusal (+5 more)

### Community 67 - "radio-group.tsx"
Cohesion: 0.18
Nodes (14): LOOK, PaymentMethodPicker(), ADR-0025, RadioCard(), ShippingOptions(), RadioGroup(), RadioGroupProps, radiosOnly() (+6 more)

### Community 68 - "mega-nav.tsx"
Cohesion: 0.17
Nodes (16): currentSection(), MegaNav(), MORE_ROOTS, PANEL_ALIGN, getNavItems(), NavItem, NavLink, NavigationMenu() (+8 more)

### Community 69 - "schemas/loyalty.ts"
Cohesion: 0.12
Nodes (16): phoneHolder, phoneSpend, phoneSchema, birthdayOfferSchema, climbs(), loyaltyClubSchema, LoyaltyLookup, LoyaltyLookupRequest (+8 more)

### Community 70 - "vouchers/mock.ts"
Cohesion: 0.15
Nodes (17): listed(), saved, seededAccounts, seededWallet(), ADR-0039, wallets, walletState(), welcomeWallet() (+9 more)

### Community 71 - "preview.tsx"
Cohesion: 0.17
Nodes (12): beVietnamPro, mightyWings, utmAvo, RootNotFound(), SiteDocument(), CartHydrator(), InstantBack(), resetMockAddressesState() (+4 more)

### Community 72 - "account-loading.tsx"
Cohesion: 0.15
Nodes (5): AccountLoading(), AccountOutlines(), AccountPage, Outlines, OutlinesContext

### Community 73 - "opener.ts"
Cohesion: 0.20
Nodes (13): ForgotPasswordOpener(), SignInOpener(), SignUpOpener(), AuthOpener(), AuthStep, isOpenerStep(), NEXT_PARAM, OPENER_PARAM (+5 more)

### Community 74 - "lockedLine"
Cohesion: 0.15
Nodes (15): LoyaltyView(), lookUp(), onSubmit(), ChangePasswordForm(), onSubmit(), requestCode(), ForgotPasswordStep(), onSubmit() (+7 more)

### Community 75 - "guides/[slug]/page.tsx"
Cohesion: 0.18
Nodes (14): generateMetadata, GuidePage(), ADR-0019, PolicyLayout(), askedPolicy(), generateMetadata, PolicyPage(), PolicyPageProps (+6 more)

### Community 76 - "support/mock.ts"
Cohesion: 0.14
Nodes (12): guides, ADR-0019, policies, ADR-0019, FOOTER_ONLY, guideFeedback, mockSupport, Support (+4 more)

### Community 77 - "select.tsx"
Cohesion: 0.20
Nodes (14): Select(), SelectContent(), SelectGroup(), SelectItem(), selectItemClass, SelectLabel(), selectListClass, SelectScrollDownButton() (+6 more)

### Community 78 - "account-shell.tsx"
Cohesion: 0.16
Nodes (13): AccountShellDict, ROW_LOOK, ADR-0028, ADR-0035, Progress(), ProgressIndicator(), ProgressTrack(), artwork (+5 more)

### Community 79 - "plp-card.ts"
Cohesion: 0.23
Nodes (12): LensRow(), matchesSearch(), searchText(), LensLine, lensLineOf(), CARD_VIEWS, cardImage(), CardView (+4 more)

### Community 80 - "header.tsx"
Cohesion: 0.18
Nodes (11): AnnouncementBar(), Logo(), SiteShell(), ADR-0034, ADR-0014, CART_BADGE_HANDLE, CART_ICON_HANDLE, released (+3 more)

### Community 81 - "editorial/mock.ts"
Cohesion: 0.15
Nodes (12): about, makeupLooks, Editorial, FEATURED_SLUG, mockEditorial, searchable(), About, ArticleList (+4 more)

### Community 82 - "mock/index.ts"
Cohesion: 0.22
Nodes (11): addresses, favorites, MockUser, users, cartVoucher, saveableVouchers, SAVED_DAYS, vouchers (+3 more)

### Community 83 - "Coolmate.me — Feature & Structure Analysis"
Cohesion: 0.12
Nodes (15): 1.1 Announcement bar, 1.2 Utility topbar (above main header), 1.3 Main header, 1.4 Mega-menu (per top-level nav item), 1.5 Footer, 1.6 Cookie consent, 1. Global Site Chrome (present on every page), 2.1 Product card (recurring component, used everywhere: homepage carousels, PDP recommendations, collection grids) (+7 more)

### Community 84 - ".storybook/vitest.setup.ts"
Cohesion: 0.17
Nodes (12): Frame, FRAME_HEIGHT, FRAME_WIDTHS, isFrame(), viewportOptions, nextFrame(), pageHeight(), ProvidedContext (+4 more)

### Community 85 - "homePath"
Cohesion: 0.21
Nodes (11): LocaleError(), LocaleNotFound(), BoundaryStrings, BoundaryStringsContext, BoundaryStringsProvider(), useBoundaryStrings(), homePath(), config (+3 more)

### Community 86 - "quiz-card.tsx"
Cohesion: 0.24
Nodes (12): BACK_CARDS, ListingQuizLink(), Look, QuizCard(), answer(), ADR-0036, throwCard(), flyToCart() (+4 more)

### Community 87 - "code-step.tsx"
Cohesion: 0.22
Nodes (13): InputOTP(), InputOTPSlot(), CodeStep(), resend(), run(), verify(), Dict, digitsOf() (+5 more)

### Community 88 - "scripts"
Cohesion: 0.13
Nodes (15): scripts, build, build-storybook, dev, knip, lint, start, storybook (+7 more)

### Community 89 - "result-blocks.tsx"
Cohesion: 0.16
Nodes (9): FavoritesGrid(), ArticleResults(), Block(), BlockProps, LensResults(), NothingFound(), ProductGrid(), FavoritesStore (+1 more)

### Community 90 - "shipping/mock.ts"
Cohesion: 0.24
Nodes (8): locations, defaultShippingOptions, shippingOptionLabels, shippingRates, mockShipping, Shipping, ShippingError, ShippingOption

### Community 91 - "newsletter/route.ts"
Cohesion: 0.27
Nodes (8): POST(), newsletter, mockNewsletter, Newsletter, SubscribeRequest, subscribeRequestSchema, SubscriptionAck, subscriptionAckSchema

### Community 92 - "payment/route.ts"
Cohesion: 0.20
Nodes (9): actionRequestSchema, GET(), POST(), ADR-0022, GET(), ADR-0022, ADR-0006, OrderError (+1 more)

### Community 93 - "account/layout.tsx"
Cohesion: 0.35
Nodes (8): AddressesOutline(), FavoritesOutline(), OrderOutline(), OrdersOutline(), ProfileOutline(), Tabs(), times(), VouchersOutline()

### Community 94 - "about-view.tsx"
Cohesion: 0.20
Nodes (5): AboutView(), Opening(), Picture(), SectionProps, PictureStrip()

### Community 95 - "Coding standards"
Cohesion: 0.18
Nodes (10): Coding standards, Copy and i18n, Data and seams, Derived values, Money and cart, Stories, Testing, TypeScript and schemas (+2 more)

### Community 96 - "page-numbers.tsx"
Cohesion: 0.36
Nodes (8): shownPages(), Pagination(), PaginationContent(), PaginationEllipsis(), PaginationItem(), PaginationLink(), PaginationNext(), PaginationPrevious()

### Community 97 - "checkout.ts"
Cohesion: 0.20
Nodes (9): pricedLineSchema, addressSchema, CheckoutRead, checkoutReadSchema, shippingOptionLabelSchema, shippingOptionSchema, shippingQuoteRequestSchema, shippingQuoteResponseSchema (+1 more)

### Community 98 - "mockServiceWorker.js"
Cohesion: 0.36
Nodes (8): activeClientIds, getResponse(), handleRequest(), IS_MOCKED_RESPONSE, resolveMainClient(), respondWithMock(), sendToClient(), serializeRequest()

### Community 99 - "consent.ts"
Cohesion: 0.33
Nodes (8): asking(), CONSENT_KEY, keptSchema, listeners, reopened(), subscribe(), useConsentGranted(), useConsentQuestion()

### Community 100 - "emptyTitledPage"
Cohesion: 0.32
Nodes (6): { Page, generateMetadata }, { Page, generateMetadata }, emptyTitledPage(), EmptyTitledPage(), generateMetadata(), read()

### Community 101 - "product/[slug]/layout.tsx"
Cohesion: 0.32
Nodes (6): ProductLayout(), generateMetadata, ProductPage(), Outline, PageOutline(), readProduct

### Community 102 - "Agent skills"
Cohesion: 0.25
Nodes (7): Agent skills, Domain docs, Feature workflow, iPhone Safari, Issue tracker, Knowledge graph, Triage labels

### Community 103 - "read-loyalty.ts"
Cohesion: 0.32
Nodes (7): AccountMenu(), announce(), AnnounceTierUp(), readLoyaltyAndAnnounce(), TierUpDict, LoyaltyRead, Tier

### Community 104 - "cookie.ts"
Cohesion: 0.43
Nodes (6): secret(), sign(), signSession(), verifySession(), SESSION_COOKIE, SESSION_MAX_AGE_SECONDS

### Community 105 - "locations/index.ts"
Cohesion: 0.43
Nodes (4): GET(), locations, Locations, mockLocations

### Community 106 - "support/page.tsx"
Cohesion: 0.43
Nodes (6): generateMetadata, SupportPage(), ADR-0032, ReturnDialog(), contactHotline(), contactZalo()

### Community 107 - "Issue tracker: GitHub"
Cohesion: 0.29
Nodes (6): Conventions, Issue tracker: GitHub, Pull requests as a triage surface, Wayfinding operations, When a skill says "fetch the relevant ticket", When a skill says "publish to the issue tracker"

### Community 108 - "package.json"
Cohesion: 0.29
Nodes (6): msw, workerDirectory, name, private, version, .storybook/public

### Community 110 - "drawer-play.ts"
Cohesion: 0.73
Nodes (5): dragFinger(), scrollsBeforeItCloses(), staysOpen(), swipeCloses(), wait()

### Community 111 - "mock/orders.ts"
Cohesion: 0.33
Nodes (5): HOME_ADDRESS, OFFICE_ADDRESS, orders, ADR-0026, StoredOrder

### Community 112 - "0037-the-product-page-shows-what-figma-draws-one-buy-box-serves-four-places.md"
Cohesion: 0.33
Nodes (3): Eye Enlargement is computed at the point of use, never stored on `ProductSpecs`, Eye enlargement band derives from `graphicDiameter`, not `diameter`, The product page shows what Figma draws, and one buy box serves four places

### Community 113 - "0018-article-product-strips-derive-from-reading-theme.md"
Cohesion: 0.33
Nodes (4): An Article's inline products come from its Reading Theme, not from the Article, Consequences, Consequences, The Support hub is the only FAQ, policies are pages, and Article text has blocks

### Community 114 - "Domain Docs"
Cohesion: 0.33
Nodes (5): Before exploring, read these, Domain Docs, File structure, Flag ADR conflicts, Use the glossary's vocabulary

### Community 115 - "An order says which actions it allows, and the voucher wallet is the member's own"
Cohesion: 0.40
Nodes (4): Amendment (spec #425, owner, 21 Dec), Amendment (spec #466, designer answer 9, owner, 21 Dec), An order says which actions it allows, and the voucher wallet is the member's own, Consequences

### Community 116 - "Faults only an iPhone shows"
Cohesion: 0.40
Nodes (4): Faults only an iPhone shows, On a real phone, See the gap in the simulator, What Safari does up there (measured in #543, iOS 27.2)

### Community 117 - "Vivimoon.vn — Live Site Data-Model Audit"
Cohesion: 0.40
Nodes (4): 1. Site structure, 2. Product detail page — data fields observed, 3. Open question — not acted on, Vivimoon.vn — Live Site Data-Model Audit

### Community 118 - "AGENTS.md"
Cohesion: 0.50
Nodes (3): Next.js upgrade reminders, Storybook, This is NOT the Next.js you know

### Community 119 - "Order lookup is by order code alone, shown inline"
Cohesion: 0.50
Nodes (3): Amendment (spec #466, designer answer 8, owner, 21 Dec), Consequences, Order lookup is by order code alone, shown inline

### Community 120 - "Guest orders earn Held Points, credited when an account verifies the phone"
Cohesion: 0.50
Nodes (3): Amendment (December 2026, ADR-0038), Consequences, Guest orders earn Held Points, credited when an account verifies the phone

### Community 121 - "One product list; tiles and the quiz are filters on it"
Cohesion: 0.50
Nodes (3): Amendment (spec #526, designer answer 21, owner, 23 Dec), Amendment (spec #526, designer answer 22, owner, 23 Dec), One product list; tiles and the quiz are filters on it

### Community 122 - "README.md"
Cohesion: 0.50
Nodes (3): Deploy on Vercel, Getting Started, Learn More

## Knowledge Gaps
- **801 isolated node(s):** `PREFIXES`, `SHELLS`, `VALUE_OPTIONS`, `UNIT`, `TEST_SCRIPTS` (+796 more)
  These have ≤1 connection - possible missing edges or undocumented components.
- **63 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `cn()` connect `cn` to `products/page.tsx`, `Locale`, `listing-frame.tsx`, `cancel-order-dialog.tsx`, `checkout-view.tsx`, `dictionaries.ts`, `i18n/config.ts`, `articles/(list)/page.tsx`, `forgot-password-step.tsx`, `page-transition.tsx`, `loyalty-view.tsx`, `add-to-cart.tsx`, `collection-filters.tsx`, `apiRequest`, `address-book.tsx`, `product/[slug]/page.tsx`, `listing-url.ts`, `complete-profile-step.tsx`, `cn.ts`, `account-menu.tsx`, `search-panel.tsx`, `footer.tsx`, `remember-search.tsx`, `collection/[slug]/page.tsx`, `cart-line-item.tsx`, `facet-browser.tsx`, `qr-transfer-view.tsx`, `display-status.ts`, `toast.tsx`, `success-view.tsx`, `mobile-nav.tsx`, `sign-up-step.tsx`, `radio-group.tsx`, `mega-nav.tsx`, `preview.tsx`, `guides/[slug]/page.tsx`, `select.tsx`, `account-shell.tsx`, `header.tsx`, `homePath`, `quiz-card.tsx`, `code-step.tsx`, `result-blocks.tsx`, `account/layout.tsx`, `about-view.tsx`, `page-numbers.tsx`, `support/page.tsx`?**
  _High betweenness centrality (0.100) - this node is a cross-community bridge._
- **Why does `Locale` connect `Locale` to `products/page.tsx`, `getDictionary`, `cancel-order-dialog.tsx`, `checkout-view.tsx`, `dictionaries.ts`, `i18n/config.ts`, `articles/(list)/page.tsx`, `forgot-password-step.tsx`, `loyalty-view.tsx`, `add-to-cart.tsx`, `collection-filters.tsx`, `apiRequest`, `address-book.tsx`, `product/[slug]/page.tsx`, `listing-url.ts`, `loyalty/mock.ts`, `search.ts`, `editorial.ts`, `cn.ts`, `page-metadata.ts`, `account-menu.tsx`, `analytics.ts`, `search-panel.tsx`, `footer.tsx`, `collection/[slug]/page.tsx`, `cart-line-item.tsx`, `default-rx.ts`, `facet-browser.tsx`, `qr-transfer-view.tsx`, `display-status.ts`, `success-view.tsx`, `mobile-nav.tsx`, `sign-up-step.tsx`, `mega-nav.tsx`, `vouchers/mock.ts`, `preview.tsx`, `guides/[slug]/page.tsx`, `account-shell.tsx`, `plp-card.ts`, `header.tsx`, `homePath`, `quiz-card.tsx`, `code-step.tsx`, `result-blocks.tsx`, `shipping/mock.ts`, `account/layout.tsx`, `about-view.tsx`?**
  _High betweenness centrality (0.025) - this node is a cross-community bridge._
- **Why does `Dictionary` connect `dictionaries.ts` to `products/page.tsx`, `Locale`, `listing-frame.tsx`, `cancel-order-dialog.tsx`, `checkout-view.tsx`, `articles/(list)/page.tsx`, `forgot-password-step.tsx`, `page-transition.tsx`, `loyalty-view.tsx`, `add-to-cart.tsx`, `collection-filters.tsx`, `apiRequest`, `address-book.tsx`, `product/[slug]/page.tsx`, `complete-profile-step.tsx`, `editorial.ts`, `cn.ts`, `page-metadata.ts`, `account-menu.tsx`, `search-panel.tsx`, `footer.tsx`, `en.ts`, `cart-line-item.tsx`, `default-rx.ts`, `facet-browser.tsx`, `qr-transfer-view.tsx`, `display-status.ts`, `success-view.tsx`, `mobile-nav.tsx`, `sign-up-step.tsx`, `radio-group.tsx`, `mega-nav.tsx`, `select.tsx`, `account-shell.tsx`, `plp-card.ts`, `header.tsx`, `homePath`, `quiz-card.tsx`, `code-step.tsx`, `result-blocks.tsx`, `page-numbers.tsx`, `read-loyalty.ts`?**
  _High betweenness centrality (0.022) - this node is a cross-community bridge._
- **What connects `PREFIXES`, `SHELLS`, `VALUE_OPTIONS` to the rest of the system?**
  _801 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `products/page.tsx` be split into smaller, more focused modules?**
  _Cohesion score 0.054858934169279 - nodes in this community are weakly interconnected._
- **Should `tap-pages.mjs` be split into smaller, more focused modules?**
  _Cohesion score 0.060655737704918035 - nodes in this community are weakly interconnected._
- **Should `getDictionary` be split into smaller, more focused modules?**
  _Cohesion score 0.08106473079249849 - nodes in this community are weakly interconnected._