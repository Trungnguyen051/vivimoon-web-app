# Order lookup is by order code alone, shown inline

**Status:** accepted — supersedes ADR-0006. Amended below: the lookup also takes the Carrier Tracking Code (spec #466). Settled during the Track Order redesign grill (Figma "Tra cứu đơn hàng", node 29:28).

ADR-0006 made guest tracking an emailed link: `POST /api/orders/track` took a code plus phone/email, always answered with the same acknowledgement, and the order itself was only ever shown behind a signed, expiring token. That closed the enumeration oracle, at the cost of a lookup page that could never say "not found" and never showed the order itself.

The wireframe asks for the opposite: one order-code field, the order rendered inline under it — recipient, phone and address included — and an explicit "Không tìm thấy đơn hàng" state naming the code typed. Three alternatives were weighed and rejected: keeping ADR-0006 and only restyling (loses the inline result and the not-found state the design is built around), code plus phone/email (one extra field the design does not have), and a member-only code lookup with guests kept on the emailed link (two flows for one page).

So anyone holding an order code can read that order — a member's order as much as a guest's, signed in or not. The lookup answers with the order minus its owner, email and payment. What keeps this tolerable is that order codes stay random rather than sequential (`VVM-` + 16 CSPRNG base32 characters — 80 bits, typeable yet unguessable; spec §10): a code is a bearer secret, not a counter. **Never make order codes sequential or guessable** — with this ADR in place, that change alone would turn the lookup into an address-harvesting oracle.

## Consequences

The emailed tracking link, its token route and its token page are removed; checkout still collects an email (order confirmation needs it). A not-found answer now distinguishes "no such code" from "found", which is accepted. The result lives at `?code=` (shareable, refreshable), so the code also lands in browser history and server logs — accepted; the page sets `referrer: no-referrer` so it never leaks through a Referer header. Rate limiting is deferred to the real backend: at 80 bits, guessing a live code is infeasible even unthrottled (≈38 years at 1,000 req/s against a million orders), so a limit here would guard load, not privacy. If the preview needs one before then, a Vercel Firewall rule on `/api/orders/track` does it without app code.

## Amendment (spec #466, designer answer 8, owner, 21 Dec)

- The one field also takes the **Carrier Tracking Code**. The page sends what was typed and the backend decides what it matches: an Order Code first, then a carrier's code, both read leniently.
- The Order Code stays a bearer secret: whoever holds it sees the whole public order, as above. The carrier's code is printed on the parcel and is no secret, so by it only the signed-in member who owns the order sees everything. Anyone else gets a **masked read** from the backend: the recipient's name, phone and Order Code masked, the address down to its province, no note and no lens powers. Products, totals, status and the carrier's code are shown to both.
- The Order Code is masked because with it the label's reader could look the order up again in full, or cancel an unpaid QR order from the QR page. The masked one finds nothing, and the QR page takes no carrier's code.
- The page masks nothing and does not know which kind of code was typed: it draws the strings it gets. Another answer to what a non-owner sees changes the backend's data, not the page.
- **The backend must limit how often Order Lookup can be tried.** The sentence above that "a limit here would guard load, not privacy" no longer holds: carriers' codes can be guessed, Order Codes cannot, and each guess that lands shows what someone bought and to which province it goes.
- What a non-owner sees is the working default for designer question 26, still open; no frame draws a masked result.

## Amendment (designer answer 26, owner, 27 Dec)

- A masked read now says **nothing of who the order is for**: the backend sends no `address`, where it sent a masked name, a masked phone and the province. The page draws no recipient, phone or address row for it; "Thông tin giao hàng" keeps the shipping method, the sales channel and the carrier's code. The Order Code stays masked and the rest of the amendment above stands.
- This replaces the working default of the last point above. It also takes the province out of what a guessed carrier's code shows; what was bought still shows, so the limit on tries is still needed.
