# A sticky bar is the only action on cart and checkout; checkout holds no voucher or points control

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #316).

The Finalize UI redraws the whole purchase: cart, checkout, the QR payment page and order success, for guests and members, on both widths. The app's versions carried more than is drawn. The cart had a multi-tier progress bar, a button inside the summary card and a mini cart drawer. Checkout had a voucher block, a points switch, saved-address cards with an inline form, a notification-channel picker and a pre-picked payment method. The QR page listed bank details. The success page repeated the order.

We considered:
- Keeping the controls Figma does not draw (voucher and points at checkout, the pre-filled default address, the bank details). Each is useful, but none is drawn, and the standing rule of this map is to build what Figma draws and list the rest as a designer gap.
- A static button inside the summary card, as two frames show below the fold. The full-page frames have no such button and the designer's notes say "Thanh action bar sticky ở đáy màn hình", so the in-card buttons are leftovers.

We chose:
- **A sticky bar at the bottom of the screen is the only action button**, on both widths: "Đặt hàng" in the cart, "Thanh toán" at checkout, with the total and "Tiết kiệm". On mobile its chevron opens the "Chi tiết thanh toán" sheet. Its button stays disabled when nothing is ticked, a line is no longer sold, or the shown total is not current (#299).
- **A Voucher is picked in the cart only.** The picked code is saved with the cart, so it survives a reload on the way to checkout. The account wallet's "Dùng" sets the same slot and sign-out clears it. Checkout shows the discount it is given and has no voucher control.
- **Checkout has no points switch.** The storefront no longer says whether points are spent; the backend decides.
- **Checkout is one form for guest and member**: recipient name, recipient phone, Loyalty Phone, email, Tỉnh/Thành phố, Phường/Xã, street, note. It starts empty for a guest; a member's starts with one Address (amendment of 22 Dec below).
- **An Address has two levels**, Tỉnh/Thành phố and Phường/Xã, picked from `GET /api/locations`. It drops `district` and `label`; the email on the checkout form belongs to the order (the saved Address's own is in the amendment below).
- **One Address Book**, a pop-up with a list, add, edit, delete and set-default, built once and used by checkout and the account pages. At checkout "Sử dụng" fills the form; typing in the form saves nothing to the book.
- **Shipping is a choice the shopper makes** between the options the backend offers, with nothing picked at first. So is payment: COD, QR or MoMo. The last method used is no longer pre-picked.
- **The Loyalty Phone is its own order field** (see the note on ADR-0024).
- **The QR page shows the code, the countdown, "Huỷ đơn hàng" and "Chuyển khoản thành công".** Cancelling works with the Order Code alone, for an unpaid QR order only, and returns the shopper to the cart. Switching to COD from this page goes.
- **Order success shows the Order Code, the two buttons, the support card, the points card and a product row**, the same for guest and member.
- **The mini cart drawer is deleted.** "Mua lại" adds its lines and opens the cart page. Buy Now still goes straight to checkout.
- **The work is two specs**: "Cart", then "Checkout to order success". Each includes Storybook stories of its finished pages at 1440 and 375.

Where the shell shows on these pages is ADR-0034.

## Consequences

- A member can no longer choose to spend points or change a Voucher at checkout.
- The QR page shows no bank name, account number, amount or transfer note and has no "save image". A shopper on a phone cannot scan their own screen; this is with the designer.
- "Xoá tất cả", a line's "Xoá", checkout's "Xoá địa chỉ" and "Huỷ đơn hàng" act at once. No confirm step is drawn.
- Amended 27 Dec 2026 (designer answer 27, owner): "Xoá tất cả" asks first (`2649:72001`; desktop is not drawn and takes the same pop-up). A line's "Xoá" still acts at once.
- Amended 22 Dec 2026 (spec #425, owner): on the account's address page "Xoá địa chỉ" asks first (`1297:31145`, `1357:27392`), and an Address may carry an optional email, typed in that page's desktop edit pop-up (`1297:31072`). Checkout's frames draw no confirm, so its Address Book is unchanged.
- Amended 29 Dec 2026 (designer answer 48, owner): the optional email is typed in every edit form of an Address, the account page's phone pop-up included (`1357:27320` draws none and is to be redrawn).
- Amended 22 Dec 2026 (#421, designer answer 10, owner): a member's checkout starts filled with one Address, as if "Sử dụng" had been pressed on it. The backend chooses it (the default Address, else the last Order's) and the checkout read carries it, optional and display-only (ADR 0041); the front end derives and picks nothing, and never fills over what the shopper typed. A guest's form, and a member's with no Address to send, start empty. Shipping and payment are still not picked.
- The cart advertises only free shipping. Other Spend Tiers still apply when the backend applies them.
- The success page no longer shows the order's details, its status, a sign-up panel or the first-wear reads. Order details are reached from "Theo dõi đơn hàng".
- The storefront adds up no money (ADR-0003): the discount total, its split, the line's discount percent and the free-shipping amount left all come in the pricing response, listed in `docs/backend-expectations.md`.
- States the design does not draw keep today's behaviour in the new layout: a line no longer sold, an accessory line, an expired QR code, a MoMo order, a wrong phone or email format.
- Deleted with this: `MiniCart`, `AddressCards`, `ShippingBlock`, `SpendTierProgress`, `CartUpsell`, `VoucherPicker`.
- Amended 22 Dec 2026 (#422, ADR-0044): the designer says there are no points at all, so there is nothing for a checkout points control to decide, and the success page's card shows progress to the next member tier. The Loyalty Phone stays.
