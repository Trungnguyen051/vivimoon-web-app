# Sign-in is by phone and password only, and the welcome steps belong to sign-up

**Status:** accepted. Settled in the Finalize UI restyle map of December 2026 (issue #313). Amends ADR-0021.

ADR-0021 made the phone the sign-in name but kept two other ways in: an email typed into the phone-labelled field, so older email accounts kept working, and Google and Apple buttons, whose accounts may have no phone at all. The app also opened a welcome dialog for any signed-in account that had not answered it, on every visit, a first Google or Apple sign-in included.

The Finalize UI draws none of that. The sign-in and sign-up pop-ups (ADR-0030) have no Google or Apple button on either width, and no screen for linking a phone to such an account; one rule note still names "Liên kết số điện thoại" but nothing draws it. The phone field takes ten digits on a number keypad, and the button stays off until it has them. Completing the profile and the welcome with its vouchers are drawn as the last two steps of sign-up, inside the same pop-up.

We considered:
- Keeping the Google and Apple buttons although they are not drawn. It keeps a way in for those accounts, but it adds controls the design does not have and leaves the undrawn link-phone step to invent.
- Removing the buttons and deleting the two routes behind them. It is tidier, but the designer's own note suggests the screens may come back, and the routes cost nothing while they sit unused.

We chose to follow the design: the pop-up signs in by phone and password only. The Google and Apple buttons are removed. `/api/auth/google`, `/api/auth/apple` and their mock were first kept, uncalled, until the designer drew the link-phone step or said it was gone; on 21 December 2026 the designer said phone sign-in only, every other way gone for good (#311), so they are deleted (#424).

## Consequences

- An account made with Google or Apple, or one that has only an email, cannot sign in through the pop-up. The site is not live, so no shopper is locked out today.
- The sign-in request still carries an "identifier"; what it accepts is the backend's. Only the form narrowed.
- The password rule tightens to what the design writes: at least 8 characters, with letters and digits. ADR-0021's phone-verification gate is unchanged: a sign-up abandoned at the code step still leaves no account.
- Completing the profile and the welcome are steps of the sign-up pop-up, shown once, straight after the code is verified. They do not reopen on a later visit, so `onboardedAt` is dropped from the account; the birthday banner in the Account Menu is the later prompt.
- Closing the pop-up at the complete-profile step refreshes the page as signed in, because the account already exists. (No close shows a toast: ADR 0030.) The hand-over about closing at the link-phone step has nothing to decide: the step is not drawn.
- A password reset signs the shopper in when it succeeds, as the design's note says, instead of sending them to sign in again.
- Forgot password shows "Số điện thoại chưa đăng ký tài khoản Vivimoon." as drawn when the backend says the phone has no account. Sign-up already tells the same fact; whether to reveal it is the backend's.
