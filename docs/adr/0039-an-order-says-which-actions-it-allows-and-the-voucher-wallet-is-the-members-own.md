# An order says which actions it allows, and the voucher wallet is the member's own

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #317).

The Finalize UI redraws the account pages: account info, the change-password pop-up, order history and detail, the voucher wallet and the address book. Three things in it could not be built as the app stood.

First, the buttons on an order. The app decided them itself: cancel while `placed` or `confirmed`, three links once delivered. The design draws five (Huỷ đơn hàng, Đã nhận được hàng, Hoàn hàng, Đánh giá, Mua lại) and its own notes disagree about when. The desktop rule says cancel only while "Chờ xác nhận"; both order lists, the order detail and the mobile note also draw it on "Đang đóng gói". A delivered order gets four different sets of buttons across the two widths and their notes.

Second, vouchers. The app showed every member the same list of currently valid Vouchers. The design draws a wallet: three tabs (Có thể dùng, Đã dùng, Hết hạn), a box to save a code, and a used voucher that names the order it was spent on.

Third, the account's own address. On mobile `/account` was a menu-only page; the design has no such page, because the Account Menu (ADR-0035) is the menu.

We considered, for the order buttons:
- Keeping the rule in the page and picking one of the designer's versions. Whichever we picked would be a commerce rule written in the storefront, against ADR-0028, and wrong the day the backend's rule differs.
- Having each order carry the actions it allows. The page then draws what it is given.

We chose:
- **An order says which Order Actions it allows**: cancel, received, return, buy again (`review` was dropped: see the amendment). The order card, the order detail and the tracking result draw the allowed ones, in the drawn order and style. "Chi tiết" is always there. No status rule lives in the page.
- **Five display statuses.** The pills and tabs are Chờ xác nhận, Đang đóng gói, Đang giao, Đã giao, Đã huỷ. The app's eight statuses map onto them: placed; confirmed and packed; shipped and out for delivery; delivered; cancelled. A returned order keeps its own label, as no pill is drawn for it.
- **The Voucher Wallet is per member.** The account page lists the member's own vouchers by state, saves a code into it, and shows each voucher's terms as text the backend supplies. The cart's list of Vouchers and its rules are unchanged (ADR-0038); "Dùng" only hands the cart a picked code.
- **`/account` goes to `/account/profile`** on both widths, and the mobile menu-only page is deleted.
- **List state lives in the address**: `/account/orders?status=&page=` and `/account/vouchers?tab=`. The browser's Back returns to the same tab, which is what the designer's note asks for, with no state store.
- **Account info is one page at one address.** It switches between viewing and editing on both widths; mobile lays the edit state out as its own screen with a sticky bar. There is no `/account/profile/edit`.
- **Change password is a pop-up with no address**, opened from the Account Menu's row on both widths.

## Consequences

- The mock cancels while `placed`, `confirmed` or `packed` (`packed` added by the amendment below), which with the status mapping renders the frames as drawn. Who may cancel, when a return is offered, and the 15-minute auto-cancel of an unpaid QR or MoMo order are the backend's.
- Cancelling sends a reason: one of five, with up to 200 characters of text for "Lý do khác". The refund box is information; the storefront refunds nothing.
- "Đã nhận được hàng" is a new call that marks the order delivered. "Hoàn hàng" opens the returns policy page (ADR-0032); no return flow is drawn (amended: it opens the contact-support pop-up). "Mua lại" adds the lines still sold and opens the cart page (the mini cart is gone), with a toast for what was left out.
- ~~The review status of each line stays on the order detail.~~ Dropped, see the amendment.
- Not drawn, so removed from the account pages with their code: the delete-account dialog, the Default Rx editor in Account info, the address label, the inline address forms, the sign-out button inside Account info. The `DELETE /api/account` route stays, with no screen reaching it, until the designer draws a way to delete an account: a shopper's right to erase their data should not depend on a missing frame.
- The default Address can no longer be deleted; the shopper makes another one the default first. This replaces "deleting the default promotes the next one".
- Birthday is saved once and then locked; the backend refuses a second change. The field is the browser's own date input, with today as the latest day, so no date-picker dependency is added.
- The 5-tries, 15-minute lock on a wrong current password, and signing other devices out after a change, are the backend's. The pop-up words each refusal from its error code (and the lock's `lockedUntil`), not from the message it gets.
- The address book page is built around the `AddressBook` and `AddressForm` of the checkout spec (ADR-0038). The kit gains a Tooltip, from Base UI, for the add button at the limit.
- The spec, "Account pages", includes Storybook stories of each page at 1440 and 375 from mock data.

## Amendment (spec #425, owner, 21 Dec)

- The Order Actions lose `review`: the designer draws no "Đánh giá" button and writing a Review is retired (ADR-0026). The per-line review status on the order detail is gone with it.
- "Hoàn hàng" opens the contact-support pop-up, not the returns policy page.
- The order card leaves `return` to the detail page.
- The mock may cancel a `packed` order as well as `placed` and `confirmed`.

## Amendment (spec #466, designer answer 9, owner, 21 Dec)

- The tracking result draws no Order Actions. "The order card, the order detail and the tracking result draw the allowed ones" now names the first two only, and Order Lookup's public order carries no `actions`.
- The signed-in member who owns the order gets one button there, a link to its order detail ("Chi tiết đơn hàng", on a phone "Xem chi tiết đơn hàng"), where the actions are. Anyone else gets none. Whether the viewer owns it is the read's (`ownedByViewer`); the page compares no ids.
