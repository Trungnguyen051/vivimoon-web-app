# Sign-in is a pop-up over the page, not a page

**Status:** accepted. Settled on the Finalize UI map (#305), ticket #307.

The app had three pages, `/sign-in`, `/sign-up` and `/forgot-password`, and sent a signed-out shopper to them with a `?next=` address to come back to. The Finalize UI draws sign-in, sign-up, forgot password, OTP and link-phone as one pop-up over the page the shopper is already on, with the steps swapping inside it (560px on desktop, a centred 343px on mobile).

We considered:
- Keeping the pages. It is what is built and needs no new plumbing, but it takes the shopper off the product, cart or checkout they were on, and it is not what the design draws.
- The pop-up, with the pages kept as a fallback for direct links. It leaves two sign-in screens to style, test and keep in step, for the sake of a few old links.

We chose the pop-up as the only sign-in screen. The page layouts are deleted.

## Consequences

- The three old addresses keep working: each opens the home page with the pop-up on the matching step, and still honours `?next=`. The pop-up has no address of its own, so the browser's Back button leaves the page instead of closing it.
- Nothing redirects to `/sign-in` any more. Every entry point opens the pop-up in place: the header account icon, the favourite heart, the helpful vote, write review, the cart and checkout sign-in links, and the sign-up buttons on the order-success page.
- After signing in the shopper stays on the page, which refreshes to its signed-in state. The action that asked for sign-in is not replayed; the shopper taps it again.
- A signed-out visit to an account address shows the pop-up over an empty account frame, never account data. Signing in keeps the shopper on that exact page. Closing sends them to the home page.
- When the server refuses any action as "not signed in" (a session that ended mid-task), the pop-up opens over the page and the form underneath is left untouched, so what was typed is kept.
- Closing before sign-in or sign-up is finished clears what was typed in the pop-up and shows no toast. The design draws a red one here, "Đăng nhập thất bại"; the owner replaced it on 25 December 2026 (#617): closing is not a failure. A sign-in or sign-up fails only when the API answers with an error or the request fails, and that shows in red inside the pop-up. A successful sign-in shows the green toast "Đăng nhập thành công", as drawn.
- Closing follows each width as drawn: X or Esc on desktop, X only on mobile, and never a tap outside. The X-only rule on mobile is with the designer as an open question for keyboard and assistive-technology users.
- A phone sign-up abandoned at the OTP step still leaves no account (ADR 0021).
