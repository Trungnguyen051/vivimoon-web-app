# The backend owns commerce rules; the mock stands in for it, and a route handler makes one resource call

**Status:** accepted. Settled during the architecture-review grill of December 2026.

An architecture review found about 170 lines of pricing rules in `lib/api/resources/pricing/mock.ts`, order rules in `orders/mock.ts`, and no `upstream.ts` anywhere, and proposed moving "the rules the storefront owns" out of the mock adapters so they would survive cutover. The proposal rested on a wrong premise. Vivimoon's backend will price carts, place orders, run Loyalty and moderate Reviews. The storefront owns none of those rules. The mock exists so the frontend has data to render before the backend is ready, and the goal at cutover is that flipping `API_MODE_<RESOURCE>` (ADR-0001) changes nothing a shopper or a component can see.

Three things in the code worked against that goal. Four route handlers did work after their main resource call: `POST /api/orders` awarded or held Loyalty points and saved the preferred payment method, `POST /api/auth/otp/verify` claimed Held Points and joined guest orders, and the two Review handlers checked eligibility and media limits themselves. Route handlers sit above the seam, so after cutover that work would still run in the storefront on top of the backend doing it.

We considered:
- Moving the rules above the seam into storefront modules, as the review proposed. That makes the storefront compute money and own order rules, against ADR-0003, and duplicates what the backend will do.
- Leaving the route handlers as they are and removing the extra work at cutover. That makes cutover a code change in the riskiest handlers, which is what ADR-0001 exists to avoid.
- Writing each resource's interface as its own type instead of `typeof mock`. It adds thirteen declarations and catches nothing a real adapter's compile error would not.

We chose:
- **The mock adapters simulate the backend, follow-on steps included.** The mock's order placement awards or holds the points and saves the preferred payment method; the mock's phone verification claims Held Points and joins guest orders; the Review rules sit behind the Review calls. Mocks may call each other: together they stand in for one backend.
- **A route handler parses the request, reads the session, makes one resource call and maps the error.** `tests/` holds this with a guard over every handler.
- **The frontend's schemas in `lib/api/schemas/` stay fixed.** A real adapter translates the backend's shapes into them, so a difference in field names or nesting is absorbed in one file per resource. A schema grows only when the backend has information the frontend lacks.
- **Interfaces stay `typeof mock`.**
- **No real adapter is written until a real endpoint exists.** The first one, probably catalog since its contract tests exist, is the proof of the mechanism.

Consequences:
- The rules in the mock adapters are provisional by design. Their tests describe what the frontend expects of the backend, and `docs/backend-expectations.md` lists those expectations for the backend developer.
- In the in-between state where identity is real and commerce is still mocked, the mock's Held Points are never claimed and guest orders never join, because the real phone verification knows nothing of the mock. That state is for checking screens, and the gap is accepted.
- A future review that finds rules in a mock adapter should read this before proposing to move them.

**Note (ADR-0044):** points and Held Points are gone. The follow-on steps the mocks still play are saving the payment method on placement, joining guest orders on verification, and counting an order's total toward its Loyalty Phone on delivery.
