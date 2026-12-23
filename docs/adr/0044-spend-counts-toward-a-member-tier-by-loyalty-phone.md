# Spend counts toward a member tier, by Loyalty Phone; there are no points

**Status:** accepted; supersedes ADR-0024. Designer answer 1 (21 December 2026, on #311): "no points at all", and "Bạn vừa tích {n} điểm" was a UI mistake. Owner approved the same day; spec #466, ticket #422.

The app kept a points balance and history per account, and Held Points per phone for guests. No screen spends them and the designer says they do not exist. The Loyalty Lookup needs one figure for member and guest alike: what a phone has spent.

We decided:
- **There is no earning, spending or holding of points.** `pointsToEarn`, the ledger and the Held Points are deleted.
- **One total spend per Loyalty Phone.** An order's total counts toward the Loyalty Phone it was placed with, once, when it becomes delivered (Figma note `1290:26063`). An order with no Loyalty Phone counts toward its recipient's phone.
- **A member's tier is the tier of their account's phone**, so every screen reads one figure.

## Consequences

- "Đã nhận được hàng" is what can raise a tier, and cancelling needs no undo: an order that was never delivered never counted.
- A returned order must come back off the total. That is the backend's; no mock order returns.
- A phone typed by someone who does not own it counts toward a tier only its owner can read or use.
- A guest who signs up with that phone has its tier at once; nothing is claimed or credited.
- Copy that says "tích điểm" stays as Figma draws it until the designer renames it.
