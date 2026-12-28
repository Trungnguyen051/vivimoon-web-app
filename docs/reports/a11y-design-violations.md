# Design violations (colour contrast drawn by Figma), ticket #398

Found by the Storybook a11y check (axe-core 4.13, WCAG 2 A/AA). Each item is a colour the Figma kit draws; none was changed in code. ADR 0027: Figma decides the look, so the owner rules on each. The affected stories switch the `color-contrast` rule off, and only that rule, with a comment pointing at the item's number (until #530 they were `todo`, which turned every finding into a warning); remove the line when the item is settled.

The suggested values are the closest colour (same hue, lightness lowered or raised) that reaches 4.5:1 on every background listed; they are suggestions to compare by eye, not decisions.

Totals: 267 stories were `todo` at #398, all for contrast; #432 added 24 (291). Measured again in the fix pass of spec #425 (`npx storybook tools test run`, all 598 stories, at b0f51102): 413 stories report contrast warnings, every one of them one of D1-D10, none of another kind and no other rule; the tables below are that run, story file by story file. A story counts once in each item it shows, so the items add up to more than 413. D9 and D10 add no story of their own: each of their stories is marked for D1-D5 as well. One row was re-run since, for the round-2 toast change: `toast-host.stories.tsx` (10, was 6). #485 added the Search results' two story files and #486 six stories and #488 four to its page file, #489 the lens row's and the search panel's story files, and #490 the Article row's story file, two lens row stories and six panel stories, measured the same way. #500 added the Policy page's story file (its breadcrumb is D3). The rest of #499 added nine story files, the Article page's, the Knowledge list's and those of its parts, measured the same way.


## D1. Gold text and icons on a light surface

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `primary-4` #997E4F on white 3.85:1, on `neutral-6` #F5F5F5 3.53:1, on `primary-2` #EEE4D1 3.05:1 (needs 4.5:1; large text 3:1)
- Suggested fix: Darken `--color-primary-4` in `app/globals.css` to **#79633E** (5.73 / 5.25 / 4.54). If the gold must stay as drawn, use it only for text of 24px or more and draw smaller gold text in `primary-6` #60543F.
- Stories affected: 235, in 48 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/add-to-cart.stories.tsx` | 1095:20870, 1095:22102, 1095:26210, 1095:28257, 1127:1444, 1127:1969 | 21 |
| `components/commerce/address-book-list.stories.tsx` | 1098:76361, 1098:76839, 1098:77198, 1136:10886, 1136:10999 | 6 |
| `components/commerce/address-book-trigger.stories.tsx` | 1098:76855, 1136:11020 | 1 |
| `components/commerce/address-book.stories.tsx` | 1098:76839, 1098:78433, 1136:10999, 1136:11153 | 2 |
| `components/commerce/article-card.stories.tsx` | 1336:33405, 1351:24038 | 2 |
| `components/commerce/cancel-order-dialog.stories.tsx` | 1295:28995, 1295:29428, 1355:25985 | 7 |
| `components/commerce/cart-line-item.stories.tsx` | 1097:65109, 1097:65209, 1131:8099, 1131:8192 | 4 |
| `components/commerce/collection-carousel.stories.tsx` | 1097:30041, 1129:4170 | 2 |
| `components/commerce/knowledge-article-row.stories.tsx` | 1141:12655, 1141:12811 | 2 |
| `components/commerce/lead-article.stories.tsx` | 1088:1459, 1141:12558 | 2 |
| `components/commerce/lens-row.stories.tsx` | 1334:33301, 1334:33700, 1350:23685, 1350:23744 | 4 |
| `components/commerce/makeup-looks.stories.tsx` | 1090:1370, 1141:12569 | 5 |
| `components/commerce/order-detail-actions.stories.tsx` | 1295:28981, 1327:66473, 1424:103530, 1424:103643 | 3 |
| `components/commerce/order-item-row.stories.tsx` | 1098:71701, 1098:71703, 1133:8503 | 2 |
| `components/commerce/price-tag.stories.tsx` | 1095:20870, 1127:1444 | 1 |
| `components/commerce/product-buy-box.stories.tsx` | 1095:26210, 1129:4487, 1129:4497, 1129:4827 | 5 |
| `components/commerce/product-card.stories.tsx` | 1098:70787, 1253:43357 | 14 |
| `components/commerce/product-videos.stories.tsx` | 1097:30940, 1129:4125 | 2 |
| `components/commerce/province-ward-select.stories.tsx` | 1098:78433 | 1 |
| `components/commerce/quick-add.stories.tsx` | 1095:20870, 1095:22102, 1127:1444, 1127:1969 | 4 |
| `components/commerce/quiz-cta.stories.tsx` | 1141:12701 | 1 |
| `components/commerce/recently-viewed.stories.tsx` | 1097:30455, 1129:4402 | 2 |
| `components/commerce/sticky-action-bar.stories.tsx` | 1097:66572, 1098:71720, 1131:8672, 1135:9156 | 2 |
| `components/commerce/voucher-card.stories.tsx` | 1097:60296, 1098:73131, 1131:8449, 1136:10259 | 3 |
| `components/layout/header.stories.tsx` | 1094:5676, 1095:10773, 1095:15563, 1095:16101, 1095:16576, 1157:42581 | 4 |
| `components/layout/mobile-nav.stories.tsx` | 1121:66, 1157:43408, 1157:43547, 1157:43827, 1157:43971, 1157:44113 | 4 |
| `components/layout/search-panel.stories.tsx` | 1334:32911, 1334:33325, 1334:33731, 1350:23624, 1350:23703, 1350:23775 | 7 |
| `components/ui/badge.stories.tsx` | none named | 1 |
| `components/ui/button.stories.tsx` | none named | 2 |
| `components/ui/dialog.stories.tsx` | 1219:25983, 1301:33271, 1424:103588 | 1 |
| `features/account-menu/sign-out.stories.tsx` | 1301:33217, 1357:27663 | 2 |
| `features/auth/complete-profile-step.stories.tsx` | 1196:24767, 1430:29379 | 2 |
| `features/auth/welcome-step.stories.tsx` | 1196:24876, 1430:29436 | 3 |
| `stories/account-info-page.stories.tsx` | 1293:27231, 1293:27490, 1293:27728, 1294:28247, 1352:25169, 1352:25245 | 2 |
| `stories/address-card.stories.tsx` | 1297:30817, 1297:30858, 1357:27062, 1357:27106 | 2 |
| `stories/addresses-page.stories.tsx` | 1297:30498, 1297:30688, 1297:30926, 1297:30999, 1297:31072, 1297:31145 | 16 |
| `stories/article-page.stories.tsx` | 1091:1424, 1141:12746 | 1 |
| `stories/cart-page.stories.tsx` | 1097:60295, 1098:69992, 1098:73131, 1131:7777, 1131:8066, 1136:10236 | 12 |
| `stories/checkout-page.stories.tsx` | 1097:66580, 1098:76855, 1133:8462, 1136:11020 | 2 |
| `stories/knowledge-list-page.stories.tsx` | 1088:1371, 1141:12505 | 7 |
| `stories/order-card.stories.tsx` | 1295:28419, 1327:66674, 1355:25381, 1355:25604, 1355:25687 | 10 |
| `stories/order-detail-page.stories.tsx` | 1295:28765, 1355:25857, 1424:103643 | 6 |
| `stories/orders-page.stories.tsx` | 1295:28099, 1295:28284, 1295:29051, 1355:25254, 1355:25320, 1355:26046 | 12 |
| `stories/product-list-page.stories.tsx` | 1095:10845, 1095:12125, 1095:9685, 1098:70787, 1253:43357, 1253:50789 | 16 |
| `stories/product-page.stories.tsx` | 1095:25675, 1129:2424 | 4 |
| `stories/qr-page.stories.tsx` | 1097:69079, 1098:77598, 1135:9727 | 1 |
| `stories/search-page.stories.tsx` | 1098:70980, 1253:43419, 1336:33257, 1336:33415, 1336:33557, 1336:33642, 1336:33747, 1351:23903, 1351:24048, 1351:24173, 1351:24249, 1351:24343 | 16 |
| `stories/success-page.stories.tsx` | 1097:69421, 1098:77651, 1135:9874 | 4 |

Examples:
  - `account-signoutconfirm--desktop`: `<button type="button" tabindex="0" data-slot="button" data-variant="outline" data-tone="gold" data-size="lg" class="grou` (#997e4f on #ffffff, 3.85:1, 13.5pt (18px))
  - `account-signoutconfirm--mobile`: `<button type="button" tabindex="0" data-slot="button" data-variant="outline" data-tone="gold" data-size="lg" class="grou` (#997e4f on #ffffff, 3.85:1, 12.0pt (16px))
  - `auth-completeprofilestep--default-desktop`: `<button type="button" tabindex="0" data-slot="button" data-variant="outline" data-tone="gold" data-size="lg" class="grou` (#997e4f on #ffffff, 3.85:1, 13.5pt (18px))

## D2. White text on gold fills (buttons, badges, tabs)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: white on `primary-4` #997E4F: 3.85:1 (needs 4.5:1)
- Suggested fix: The same darker `primary-4` fixes it: white on #79633E is 5.73:1. Fixing D1 and D2 is one token change.
- Stories affected: 326, in 53 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/add-to-cart.stories.tsx` | 1095:20870, 1095:22102, 1095:26210, 1095:28257, 1127:1444, 1127:1969 | 27 |
| `components/commerce/address-book-list.stories.tsx` | 1098:76361, 1098:76839, 1098:77198, 1136:10886, 1136:10999 | 6 |
| `components/commerce/address-book.stories.tsx` | 1098:76839, 1098:78433, 1136:10999, 1136:11153 | 5 |
| `components/commerce/category-grid.stories.tsx` | 1094:5687, 1094:5729, 1122:195, 1157:41980 | 4 |
| `components/commerce/collection-carousel.stories.tsx` | 1097:30041, 1129:4170 | 2 |
| `components/commerce/collection-filters-sheet.stories.tsx` | 1253:44173, 1253:50001 | 2 |
| `components/commerce/featured-lens-carousel.stories.tsx` | 1094:6449, 1122:282 | 2 |
| `components/commerce/lead-article.stories.tsx` | 1088:1459, 1141:12558 | 2 |
| `components/commerce/newsletter-signup.stories.tsx` | 1141:12710 | 4 |
| `components/commerce/order-detail-actions.stories.tsx` | 1295:28981, 1327:66473, 1424:103530, 1424:103643 | 5 |
| `components/commerce/product-buy-box.stories.tsx` | 1095:26210, 1129:4487, 1129:4497, 1129:4827 | 5 |
| `components/commerce/product-card.stories.tsx` | 1098:70787, 1253:43357 | 14 |
| `components/commerce/quick-add.stories.tsx` | 1095:20870, 1095:22102, 1127:1444, 1127:1969 | 4 |
| `components/commerce/reading-theme-chips.stories.tsx` | 1141:12543 | 1 |
| `components/commerce/recently-viewed.stories.tsx` | 1097:30455, 1129:4402 | 2 |
| `components/commerce/shop-by-filter.stories.tsx` | 1094:5744, 1122:366 | 2 |
| `components/commerce/sticky-action-bar.stories.tsx` | 1097:66572, 1098:71720, 1131:8672, 1135:9156 | 4 |
| `components/commerce/voucher-code-box.stories.tsx` | 1097:60296, 1135:9015, 1296:29746, 1296:29847, 1355:26667, 1355:27072 | 4 |
| `components/commerce/voucher-ticket.stories.tsx` | 1097:65807, 1131:8492, 1135:9015, 1196:24876, 1296:29766, 1296:29824 | 6 |
| `components/layout/account-frame.stories.tsx` | 1295:28268, 1352:25188, 1352:25374, 1355:25304, 1357:27165, 1424:103643 | 4 |
| `components/layout/announcement-bar.stories.tsx` | 1095:7806, 1157:42580 | 2 |
| `components/layout/header.stories.tsx` | 1094:5676, 1095:10773, 1095:15563, 1095:16101, 1095:16576, 1157:42581 | 4 |
| `components/layout/mobile-nav.stories.tsx` | 1121:66, 1157:43408, 1157:43547, 1157:43827, 1157:43971, 1157:44113 | 5 |
| `components/layout/search-panel.stories.tsx` | 1334:32911, 1334:33325, 1334:33731, 1350:23624, 1350:23703, 1350:23775 | 11 |
| `components/layout/site-shell.stories.tsx` | none named | 6 |
| `components/ui/badge.stories.tsx` | none named | 1 |
| `components/ui/button.stories.tsx` | none named | 4 |
| `components/ui/product-tag.stories.tsx` | none named | 1 |
| `components/ui/sheet.stories.tsx` | 1127:2342, 1135:9691, 1140:12327 | 1 |
| `features/account-menu/account-menu.stories.tsx` | 1290:26723, 1290:27277, 1290:27831, 1352:24486, 1424:100218, 1424:100758 | 10 |
| `features/account-menu/change-password.stories.tsx` | 1294:27665, 1294:27776, 1352:25462, 1352:25549 | 8 |
| `features/auth/auth-popup.stories.tsx` | 1219:25983, 1219:26335, 1219:26687, 1429:29159, 1429:29206, 1429:29253 | 4 |
| `features/auth/code-step.stories.tsx` | 1219:29094, 1219:29427, 1430:29308, 1430:29334 | 2 |
| `features/auth/forgot-password-step.stories.tsx` | 1219:27743, 1219:28076, 1421:27442, 1421:27768, 1421:28417, 1421:28744 | 3 |
| `features/auth/sign-up-step.stories.tsx` | 1219:27039, 1219:27391, 1430:29144, 1430:29194, 1430:29251 | 2 |
| `features/auth/welcome-step.stories.tsx` | 1196:24876, 1430:29436 | 3 |
| `features/toast/toast-host.stories.tsx` | 1098:79034, 1136:11321, 1196:24921, 1221:26842, 1418:26409, 1418:26703 | 10 |
| `stories/account-info-page.stories.tsx` | 1293:27231, 1293:27490, 1293:27728, 1294:28247, 1352:25169, 1352:25245 | 5 |
| `stories/address-card.stories.tsx` | 1297:30817, 1297:30858, 1357:27062, 1357:27106 | 2 |
| `stories/addresses-page.stories.tsx` | 1297:30498, 1297:30688, 1297:30926, 1297:30999, 1297:31072, 1297:31145 | 18 |
| `stories/cart-page.stories.tsx` | 1097:60295, 1098:69992, 1098:73131, 1131:7777, 1131:8066, 1136:10236 | 12 |
| `stories/checkout-page.stories.tsx` | 1097:66580, 1098:76855, 1133:8462, 1136:11020 | 5 |
| `stories/knowledge-list-page.stories.tsx` | 1088:1371, 1141:12505 | 7 |
| `stories/order-card.stories.tsx` | 1295:28419, 1327:66674, 1355:25381, 1355:25604, 1355:25687 | 12 |
| `stories/order-detail-page.stories.tsx` | 1295:28765, 1355:25857, 1424:103643 | 12 |
| `stories/orders-page.stories.tsx` | 1295:28099, 1295:28284, 1295:29051, 1355:25254, 1355:25320, 1355:26046 | 16 |
| `stories/product-list-page.stories.tsx` | 1095:10845, 1095:12125, 1095:9685, 1098:70787, 1253:43357, 1253:50789 | 14 |
| `stories/product-page.stories.tsx` | 1095:25675, 1129:2424 | 4 |
| `stories/products-home-page.stories.tsx` | 1094:5673, 1122:169 | 2 |
| `stories/qr-page.stories.tsx` | 1097:69079, 1098:77598, 1135:9727 | 5 |
| `stories/search-page.stories.tsx` | 1098:70980, 1253:43419, 1336:33257, 1336:33415, 1336:33642, 1336:33747, 1351:23903, 1351:24048, 1351:24249, 1351:24343 | 12 |
| `stories/success-page.stories.tsx` | 1097:69421, 1098:77651, 1135:9874 | 4 |
| `stories/vouchers-page.stories.tsx` | 1296:29425, 1296:29622, 1296:29847, 1296:30085, 1296:30325, 1296:30483 | 14 |

Examples:
  - `account-accountmenu--loading-desktop`: `<p class="text-body-14">Thêm ngày sinh để nhận quà sinh nhật theo hạng thẻ – tới 50% hoặc 1 đôi lens miễn phí.</p>` (#ffffff on #997e4f, 3.85:1, 10.5pt (14px))
  - `account-accountmenu--loading-mobile`: `<h3 class="text-title-20 lg:text-title-24">Ưu đãi sinh nhật</h3>` (#ffffff on #997e4f, 3.85:1, 15.0pt (20px))
  - `account-accountmenu--read-failed-desktop`: `<p class="text-body-14">Thêm ngày sinh để nhận quà sinh nhật theo hạng thẻ – tới 50% hoặc 1 đôi lens miễn phí.</p>` (#ffffff on #997e4f, 3.85:1, 10.5pt (14px))

## D3. Grey `neutral-3` text (placeholders, dates, helper lines)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `neutral-3` #999999 on white 2.84:1, on `neutral-6` #F5F5F5 2.61:1 (needs 4.5:1)
- Suggested fix: Darken `--color-neutral-3` to **#707070** (4.95 / 4.54), or draw this text in `neutral-2` #595959 (7.0 / 6.4). `neutral-3` can stay for borders and icons, which need 3:1 (#999 on white is 2.84, so #8C8C8C reaches 3.36).
- Stories affected: 250, in 46 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/address-form.stories.tsx` | 1098:78433, 1136:11153 | 4 |
| `components/commerce/article-card.stories.tsx` | 1336:33405, 1351:24038 | 4 |
| `components/commerce/article-row.stories.tsx` | 1334:33717, 1350:23761 | 2 |
| `components/commerce/cart-line-item.stories.tsx` | none named | 2 |
| `components/commerce/checkout-form-sections.stories.tsx` | 1097:66580, 1098:72244, 1133:8462, 1133:8747, 1133:9034 | 4 |
| `components/commerce/knowledge-article-row.stories.tsx` | 1141:12655, 1141:12811 | 2 |
| `components/commerce/lead-article.stories.tsx` | 1088:1459, 1141:12558 | 2 |
| `components/commerce/lens-row.stories.tsx` | 1334:33301, 1334:33700, 1350:23685, 1350:23744 | 4 |
| `components/commerce/order-detail-view.stories.tsx` | 1295:28765, 1355:25857 | 2 |
| `components/commerce/order-item-row.stories.tsx` | 1098:71701, 1098:71703, 1133:8503 | 4 |
| `components/commerce/order-status-timeline.stories.tsx` | 1295:28902, 1355:25891 | 2 |
| `components/commerce/product-buy-box.stories.tsx` | 1095:26210, 1129:4487, 1129:4497, 1129:4827 | 1 |
| `components/commerce/product-description.stories.tsx` | 1096:28941, 1129:4018, 1129:4055 | 1 |
| `components/commerce/province-ward-select.stories.tsx` | 1098:78433 | 2 |
| `components/commerce/quick-add.stories.tsx` | 1095:20870, 1095:22102, 1127:1444, 1127:1969 | 2 |
| `components/commerce/sticky-action-bar.stories.tsx` | 1097:66572, 1098:71720, 1131:8672, 1135:9156 | 3 |
| `components/commerce/voucher-card.stories.tsx` | 1097:60296, 1098:73131, 1131:8449, 1136:10259 | 6 |
| `components/commerce/voucher-popup.stories.tsx` | 1135:9015 | 2 |
| `components/commerce/voucher-ticket.stories.tsx` | 1097:65807, 1131:8492, 1135:9015, 1196:24876, 1430:29436 | 17 |
| `components/layout/account-frame.stories.tsx` | 1295:28268, 1352:25188, 1352:25374, 1355:25304, 1357:27165, 1424:103643 | 2 |
| `components/layout/search-panel.stories.tsx` | 1334:32911, 1334:33325, 1334:33731, 1350:23624, 1350:23703, 1350:23775 | 7 |
| `components/ui/breadcrumb.stories.tsx` | none named | 2 |
| `components/ui/tabs.stories.tsx` | none named | 2 |
| `features/auth/auth-popup.stories.tsx` | 1219:25983, 1219:26335, 1219:26687, 1429:29159, 1429:29206, 1429:29253 | 8 |
| `features/auth/code-step.stories.tsx` | 1219:29094, 1219:29427, 1430:29308, 1430:29334 | 5 |
| `features/auth/complete-profile-step.stories.tsx` | 1196:24767, 1430:29379 | 2 |
| `features/auth/forgot-password-step.stories.tsx` | 1219:27743, 1219:28076, 1421:27442, 1421:27768, 1421:28417, 1421:28744 | 2 |
| `features/auth/sign-up-step.stories.tsx` | 1219:27039, 1219:27391, 1430:29144, 1430:29194, 1430:29251 | 6 |
| `features/auth/welcome-step.stories.tsx` | 1196:24876, 1430:29436 | 2 |
| `stories/account-info-page.stories.tsx` | 1293:27231, 1293:27490, 1293:27728, 1294:28247, 1352:25169, 1352:25245 | 4 |
| `stories/addresses-page.stories.tsx` | 1297:30498, 1297:30688, 1297:30926, 1297:30999, 1297:31072, 1297:31145 | 4 |
| `stories/article-page.stories.tsx` | 1091:1424, 1141:12746 | 4 |
| `stories/cart-page.stories.tsx` | 1097:60295, 1098:69992, 1098:73131, 1131:7777, 1131:8066, 1136:10236 | 8 |
| `stories/checkout-page.stories.tsx` | 1097:66580, 1098:76855, 1133:8462, 1136:11020 | 5 |
| `stories/foundations.stories.tsx` | none named | 2 |
| `stories/knowledge-list-page.stories.tsx` | 1088:1371, 1141:12505 | 7 |
| `stories/order-card.stories.tsx` | 1295:28419, 1327:66674, 1355:25381, 1355:25604, 1355:25687 | 12 |
| `stories/order-detail-page.stories.tsx` | 1295:28765, 1355:25857, 1424:103643 | 18 |
| `stories/orders-page.stories.tsx` | 1295:28099, 1295:28284, 1295:29051, 1355:25254, 1355:25320, 1355:26046 | 16 |
| `stories/policy-page.stories.tsx` | 1330:72487, 1358:28106 | 4 |
| `stories/product-list-page.stories.tsx` | 1095:10845, 1095:12125, 1095:9685, 1098:70787, 1253:43357, 1253:50789 | 16 |
| `stories/product-page.stories.tsx` | 1095:25675, 1129:2424 | 4 |
| `stories/qr-page.stories.tsx` | 1097:69079, 1098:77598, 1135:9727 | 5 |
| `stories/search-page.stories.tsx` | 1098:70980, 1253:43419, 1336:33257, 1336:33415, 1336:33557, 1336:33642, 1336:33747, 1351:23903, 1351:24048, 1351:24173, 1351:24249, 1351:24343 | 16 |
| `stories/success-page.stories.tsx` | 1097:69421, 1098:77651, 1135:9874 | 3 |
| `stories/vouchers-page.stories.tsx` | 1296:29425, 1296:29622, 1296:29847, 1296:30085, 1296:30325, 1296:30483 | 18 |

Not counted, because the check does not read a placeholder: `components/commerce/newsletter-signup.stories.tsx` (1141:12710) and `components/commerce/search-form.stories.tsx` (1141:12539) draw theirs in this grey.

Examples:
  - `auth-authpopup--default-desktop`: `<p class="text-center text-body-12 text-neutral-3 lg:text-body-14">` (#999999 on #ffffff, 2.84:1, 10.5pt (14px))
  - `auth-authpopup--default-mobile`: `<p class="text-center text-body-12 text-neutral-3 lg:text-body-14">` (#999999 on #ffffff, 2.84:1, 9.0pt (12px))
  - `auth-authpopup--filled-desktop`: `<p class="text-center text-body-12 text-neutral-3 lg:text-body-14">` (#999999 on #ffffff, 2.84:1, 10.5pt (14px))

## D4. Blue link text ("Điều kiện", text links)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `blue` #0890FF on white 3.25:1, on `neutral-6` 2.98:1 (needs 4.5:1)
- Suggested fix: Darken `--color-blue` to **#0071CE** (4.94 / 4.53).
- Stories affected: 181, in 26 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/active-filters.stories.tsx` | 1095:10845, 1095:13929, 1095:9685 | 2 |
| `components/commerce/add-to-cart.stories.tsx` | 1095:20870, 1095:22102, 1095:26210, 1095:28257, 1127:1444, 1127:1969 | 25 |
| `components/commerce/address-book-trigger.stories.tsx` | 1098:76855, 1136:11020 | 1 |
| `components/commerce/order-detail-actions.stories.tsx` | 1295:28981, 1327:66473, 1424:103530, 1424:103643 | 1 |
| `components/commerce/product-buy-box.stories.tsx` | 1095:26210, 1129:4487, 1129:4497, 1129:4827 | 5 |
| `components/commerce/quick-add.stories.tsx` | 1095:20870, 1095:22102, 1127:1444, 1127:1969 | 4 |
| `components/commerce/voucher-card.stories.tsx` | 1097:60296, 1098:73131, 1131:8449, 1136:10259 | 6 |
| `components/commerce/voucher-popup.stories.tsx` | 1135:9015 | 2 |
| `components/commerce/voucher-ticket.stories.tsx` | 1097:65807, 1131:8492, 1135:9015, 1196:24876, 1430:29436 | 19 |
| `components/layout/search-panel.stories.tsx` | 1334:32911, 1334:33325, 1334:33731, 1350:23624, 1350:23703, 1350:23775 | 7 |
| `components/ui/button.stories.tsx` | none named | 2 |
| `features/account-menu/account-menu.stories.tsx` | 1290:26723, 1290:27277, 1290:27831, 1294:27665, 1352:24486, 1352:25462 | 2 |
| `features/account-menu/change-password.stories.tsx` | 1294:27665, 1294:27776, 1352:25462, 1352:25549 | 12 |
| `features/auth/auth-popup.stories.tsx` | 1219:25983, 1219:26335, 1219:26687, 1429:29159, 1429:29206, 1429:29253 | 8 |
| `features/auth/code-step.stories.tsx` | 1219:29094, 1219:29427, 1430:29308, 1430:29334 | 6 |
| `features/auth/forgot-password-step.stories.tsx` | 1219:27743, 1219:28076, 1421:27442, 1421:27768, 1421:28417, 1421:28744 | 8 |
| `features/auth/sign-up-step.stories.tsx` | 1219:27039, 1219:27391, 1430:29144, 1430:29194, 1430:29251 | 6 |
| `features/auth/welcome-step.stories.tsx` | 1196:24876, 1430:29436 | 2 |
| `stories/account-frame.stories.tsx` | 1293:27231, 1293:27258, 1294:27665, 1352:25169, 1352:25188 | 1 |
| `stories/cart-page.stories.tsx` | 1097:60295, 1098:69992, 1098:73131, 1131:7777, 1131:8066, 1136:10236 | 6 |
| `stories/checkout-page.stories.tsx` | 1097:66580, 1098:76855, 1133:8462, 1136:11020 | 2 |
| `stories/order-detail-page.stories.tsx` | 1295:28765, 1355:25857, 1424:103643 | 18 |
| `stories/orders-page.stories.tsx` | 1295:28099, 1295:28284, 1295:29051, 1355:25254, 1355:25320, 1355:26046 | 11 |
| `stories/product-list-page.stories.tsx` | 1095:10845, 1095:12125, 1095:9685, 1098:70787, 1253:43357, 1253:50789 | 5 |
| `stories/product-page.stories.tsx` | 1095:25675, 1129:2424 | 4 |
| `stories/vouchers-page.stories.tsx` | 1296:29425, 1296:29622, 1296:29847, 1296:30085, 1296:30325, 1296:30483 | 16 |

Examples:
  - `auth-authpopup--default-desktop`: `<button type="button" class="group/button inline-...">` (#0890ff on #ffffff, 3.25:1, 12.0pt (16px))
  - `auth-authpopup--default-mobile`: `<button type="button" class="group/button inline-...">` (#0890ff on #ffffff, 3.25:1, 10.5pt (14px))
  - `auth-authpopup--filled-desktop`: `<button type="button" class="group/button inline-...">` (#0890ff on #ffffff, 3.25:1, 12.0pt (16px))

## D5. Red text on the pink tag (discount chips such as "-28%")

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `red-2` #D42E2E on `red-1` #FFD7D7: 3.77:1 (needs 4.5:1)
- Suggested fix: Darken the chip's text to **#BF2727** (4.51), or lighten `red-1` to about #FFEBEB behind the same red.
- Also here, not drawn in Figma: the shared `Badge` destructive variant (`bg-destructive/10 text-destructive`, #D42E2E on #F2E1E1 = 3.93:1, story `ui-badge--desktop`), also used in `order-detail-view.tsx` and `order-line-review.tsx`. I tried a white pill with a red border (4.96:1) and reverted it: it changes the look and no frame draws it. Same suggested fix, or the owner picks the look.
- Stories affected: 72, in 15 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/cart-line-item.stories.tsx` | 1097:65109, 1097:65209, 1131:8099, 1131:8192 | 6 |
| `components/commerce/order-item-row.stories.tsx` | 1098:71701, 1098:71703, 1133:8503 | 2 |
| `components/commerce/order-status-pill.stories.tsx` | 1295:28284, 1355:25320 | 2 |
| `components/commerce/order-status-timeline.stories.tsx` | 1295:28902, 1355:25891 | 1 |
| `components/commerce/product-card.stories.tsx` | 1098:70787, 1253:43357 | 2 |
| `components/commerce/recently-viewed.stories.tsx` | 1097:30455, 1129:4402 | 2 |
| `components/ui/badge.stories.tsx` | none named | 1 |
| `stories/cart-page.stories.tsx` | 1097:60295, 1098:69992, 1098:73131, 1131:7777, 1131:8066, 1136:10236 | 12 |
| `stories/checkout-page.stories.tsx` | 1097:66580, 1098:76855, 1133:8462, 1136:11020 | 5 |
| `stories/order-card.stories.tsx` | 1295:28419, 1327:66674, 1355:25381, 1355:25604, 1355:25687 | 3 |
| `stories/order-detail-page.stories.tsx` | 1295:28765, 1355:25857, 1424:103643 | 4 |
| `stories/orders-page.stories.tsx` | 1295:28099, 1295:28284, 1295:29051, 1355:25254, 1355:25320, 1355:26046 | 8 |
| `stories/product-list-page.stories.tsx` | 1095:10845, 1095:12125, 1095:9685, 1098:70787, 1253:43357, 1253:50789 | 14 |
| `stories/product-page.stories.tsx` | 1095:25675, 1129:2424 | 2 |
| `stories/search-page.stories.tsx` | 1098:70980, 1253:43419, 1336:33257, 1336:33415, 1336:33747, 1351:23903, 1351:24048, 1351:24343 | 8 |

Examples:
  - `cart-cartpage--empty-desktop`: `<span class="rounded-full bg-red-1 px-2 py-0.5 text-body-12 text-red-2 lg:text-body-14">-28%</span>` (#d42e2e on #ffd7d7, 3.77:1, 10.5pt (14px))
  - `cart-cartpage--empty-mobile`: `<span class="rounded-full bg-red-1 px-2 py-0.5 text-body-12 text-red-2 lg:text-body-14">-28%</span>` (#d42e2e on #ffd7d7, 3.77:1, 9.0pt (12px))
  - `cart-cartpage--guest-with-lines-desktop`: `<span class="rounded-sm bg-red-1 px-1 py-0.5 text-body-12 text-red-2">-28%</span>` (#d42e2e on #ffd7d7, 3.77:1, 9.0pt (12px))

## D6. Light-gold text on the dark-gold panel (product page specs row)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `primary-3` #C4B08E on `primary-5` #6B4F1D: 3.6:1 (needs 4.5:1)
- Suggested fix: Draw that text in **#D4C6AD** (4.52), or in `primary-2` #EEE4D1 (6.1).
- Stories affected: 5, in 2 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/product-description.stories.tsx` | 1096:28941, 1129:4018, 1129:4055 | 3 |
| `stories/product-page.stories.tsx` | 1095:25675, 1129:2424 | 2 |

Examples:
  - `commerce-productdescription--desktop`: `<span class="text-body-12 text-primary-3 lg:text-body-16">thành phần nước</span>` (#c4b08e on #6b4f1d, 3.6:1, 12.0pt (16px))
  - `commerce-productdescription--desktop-no-picture`: `<span class="text-body-12 text-primary-3 lg:text-body-16">thành phần nước</span>` (#c4b08e on #6b4f1d, 3.6:1, 12.0pt (16px))
  - `commerce-productdescription--mobile`: `<span class="text-body-12 text-primary-3 lg:text-body-16">thành phần nước</span>` (#c4b08e on #6b4f1d, 3.6:1, 9.0pt (12px))

## D7. White outline button shown on a light sheet (UI kit Buttons frame)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: white on `neutral-6` #F5F5F5: 1.09:1
- Suggested fix: The `white` tone is meant for dark surfaces; the kit sheet draws it on a light one. Draw the sample on a dark panel (e.g. `neutral-1`), or leave the sample as drawn and keep the rule off on that story.
- Stories affected: 2, in 1 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/ui/button.stories.tsx` | none named | 2 |

Examples:
  - `ui-button--variants`: `<button type="button" tabindex="0" data-slot="button" data-variant="outline" data-tone="white" data-size="lg" class="gro` (#ffffff on #f5f5f5, 1.09:1, 13.5pt (18px))
  - `ui-button--variants-mobile`: `<button type="button" tabindex="0" data-slot="button" data-variant="outline" data-tone="white" data-size="lg" class="gro` (#ffffff on #f5f5f5, 1.09:1, 10.5pt (14px))

## D8. Inactive states drawn faded: unusable voucher ticket (50% opacity) and cart line whose product is no longer sold (60% opacity)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: the faded text lands at 1.6:1 to 2.8:1 on white (#ACACAC, #84C8FF, #E58282, #9B9B9B, #CCCCCC)
- Suggested fix: WCAG 1.4.3 exempts text of an inactive component, but the "Điều kiện" and "Xoá" buttons in those cards still work. Draw the faded card at 100% opacity with the inactive text in `neutral-3`'s darker value (D3's #707070) and keep the radio/checkbox disabled, or move the opacity off the buttons.
- Stories affected: 19, in 5 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/cart-line-item.stories.tsx` | 1097:65109, 1097:65209, 1131:8099, 1131:8192 | 2 |
| `components/commerce/voucher-card.stories.tsx` | 1097:60296, 1098:73131, 1131:8449, 1136:10259 | 6 |
| `components/commerce/voucher-popup.stories.tsx` | 1135:9015 | 2 |
| `components/commerce/voucher-ticket.stories.tsx` | 1097:65807, 1131:8492, 1135:9015, 1196:24876, 1430:29436 | 3 |
| `stories/cart-page.stories.tsx` | 1097:60295, 1098:69992, 1098:73131, 1131:7777, 1131:8066, 1136:10236 | 6 |

Examples:
  - `cart-cartpage--guest-with-lines-desktop`: `<p class="text-body-12 text-neutral-2 lg:text-body-16">Đơn từ 250.000₫<span> · Mã SUMMER10</span></p>` (#acacac on #ffffff, 2.27:1, 12.0pt (16px))
  - `cart-cartpage--guest-with-lines-mobile`: `<p class="text-body-12 text-neutral-2 lg:text-body-16">Đơn từ 250.000₫<span> · Mã SUMMER10</span></p>` (#acacac on #ffffff, 2.27:1, 9.0pt (12px))
  - `cart-cartpage--line-no-longer-sold-desktop`: `<button type="button" aria-label="Xoá Sandkiss · Khoá ẩm 1 tháng" class="flex shrink-0 items-center gap-2 rounded-sm tex` (#e58282 on #ffffff, 2.67:1, 12.0pt (16px))

## D9. Green text on its green tint (the "Đã giao" order status pill)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `green` #57AF53 on its 20% tint (`green-2`, #57AF5333, #DDEFDD over white): 2.28:1 (axe reports 2.27:1; needs 4.5:1)
- Suggested fix: Darken the pill's text to **#2F6F2C** (5.09 on the tint over white, 4.73 over `neutral-6` #F5F5F5), same hue, tint unchanged. A lighter green such as #3A7F36 reaches only 4.09. The code keeps the drawn #57AF53 until the owner rules.
- Frames: the pill is `Account/ Order status` (status "Đã giao") in the delivered card of the order history: desktop `1295:28589` (pill `I1295:28589;1287:1037`, in `1295:28284`), mobile `1355:25687` (pill `I1355:25687;1349:2527`, in `1355:25320`); the same card repeats in the cancel frames `1295:28995` and `1295:29051` (desktop) and `1355:26260` (mobile list after cancel). The frames `1295:28419` and `1355:25381` draw the same pill component for other statuses. Read at `get_design_context`: desktop 14/20 `bg-[#57af5333]` `text-[#57af53]`, mobile 12/16 with the same colours.
- Stories affected: 22, in 4 story files


| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/order-status-pill.stories.tsx` | 1295:28284, 1355:25320 | 2 |
| `stories/order-card.stories.tsx` | 1295:28419, 1355:25381, 1355:25687 | 4 |
| `stories/order-detail-page.stories.tsx` | 1295:28765, 1355:25857, 1424:103643 | 6 |
| `stories/orders-page.stories.tsx` | 1295:28284, 1355:25320 | 10 |

Examples:
  - `commerce-orderstatuspill--desktop`: `<span data-status="delivered" class="inline-flex shrink-0 items-center rounded-full px-2 pt-0.5 pb-1 text-body-12 lg:px-3 lg:py-1 lg:text-body-14 bg-green-2 text-green">Đã giao</span>` (#57af53 on #ddefdd, 2.27:1, 10.5pt (14px))
  - `account-ordercard--delivered-mobile`: the same pill (#57af53 on #ddefdd, 2.27:1, 9.0pt (12px))
  - `account-orderspage--all-desktop`, `--all-mobile`, `--delivered-tab-desktop`, `--delivered-tab-mobile`, `--second-page-desktop`, `--second-page-mobile`: the same pill.
  - `account-orderdetailpage--delivered-desktop`, `--delivered-mobile`, `--return-popup-desktop`, `--return-popup-mobile` (#432): the same pill beside the order code (#57af53 on #ddefdd, 2.27:1).

## D10. Red refusal text on the cream code box (the voucher wallet on a phone)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `red-2` #D42E2E on the phone code box's cream #F4F0E8: 4.36:1 (needs 4.5:1). On desktop the box is white and the same red is 4.96:1, so only the phone fails.
- Suggested fix: Darken the refusal line to **#CC2C2C** (4.66 on #F4F0E8, 5.30 on white), same hue; or use D5's **#BF2727** (5.23 on #F4F0E8) so one darker red serves both. The code keeps the drawn #D42E2E until the owner rules.
- Frames: `Ví Voucher/ Nhập mã – lỗi`, mobile `1355:26667` (the line is its text `1355:26739` under the box `1355:26717`); desktop `1296:29847` draws the same line on a white box. "Mã này đã có trong ví" (a code already in the wallet) is not drawn; it takes the same style (#433).
- Stories affected: 5, in 3 story files

| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/newsletter-signup.stories.tsx` | 1141:12710 | 2 |
| `components/commerce/voucher-code-box.stories.tsx` | 1097:60296, 1135:9015, 1296:29746, 1296:29847, 1355:26667, 1355:27072 | 1 |
| `stories/vouchers-page.stories.tsx` | 1296:29425, 1296:29622, 1296:29847, 1296:30085, 1296:30325, 1296:30483 | 2 |

Examples:
  - `commerce-vouchercodebox--wallet-refused-mobile`: the refusal line under the box (#d42e2e on #f4f0e8, 4.36:1, 9.0pt (12px))
  - `account-voucherspage--unknown-code-mobile`: "Mã không tồn tại hoặc đã hết hạn" (#d42e2e on #f4f0e8, 4.36:1)
  - `account-voucherspage--duplicate-code-mobile`: "Mã này đã có trong ví" (#d42e2e on #f4f0e8, 4.36:1)


## D11. Grey labels on the SVip Vilenser tier card (the Loyalty Lookup page on a phone)

- Rule: `color-contrast` (WCAG 1.4.3 AA)
- Colours: `neutral-2` #595959 on `primary-3` #C4B08E: 3.31:1 (needs 4.5:1). The other three cards' lighter fills pass.
- Suggested fix: Draw the labels of this one card in **#454545** (4.54 on #C4B08E), or in `neutral-1` #1A1A1A like its values. The code keeps the drawn #595959 until the owner rules.
- Frames: `Tất cả hạng thẻ`, mobile `1139:11891` (the fourth card, `1139:11944`). Desktop `1007:3034` has no text in this colour on gold.
- Stories affected: 10, in 2 story files

| Component (story file) | Figma frames named in its stories | Stories |
|---|---|---|
| `components/commerce/tier-table.stories.tsx` | 1007:3034, 1139:11891 | 1 |
| `stories/loyalty-page.stories.tsx` | 972:5076, 1007:622, 1007:1778, 1007:2635, 1007:3305, 1139:11805, 1140:11944, 1140:12757, 2301:66366, 2301:66394 | 9 |

Examples:
  - `commerce-tiertable--mobile`: "Mức chi tiêu tối thiểu (*)" (#595959 on #c4b08e, 3.31:1, 9.0pt (12px))

## D12. Grey line on the gold "Vivimoon moments" card (the Loyalty Lookup page on desktop)

- Rule: `color-contrast` (WCAG 1.4.3 AA). axe cannot measure text on a gradient, so no story reports it; worked out by hand at #473.
- Colours: `neutral-2` #595959 on the card's gradient, #C4B08E at its darkest: 3.31:1 (needs 4.5:1; the line is 18px).
- Suggested fix: Draw the line in **#454545** (4.54 on #C4B08E), as for D11. The code keeps the drawn #595959 until the owner rules.
- Frames: `Vivimoon moments`, desktop `1007:3088` (the text `1007:3092`). The phone's `1139:11961` writes it on cream, which passes.
- Stories affected: `components/commerce/club-moments.stories.tsx` (Desktop, Pictures Desktop) and every desktop story of `stories/loyalty-page.stories.tsx`
