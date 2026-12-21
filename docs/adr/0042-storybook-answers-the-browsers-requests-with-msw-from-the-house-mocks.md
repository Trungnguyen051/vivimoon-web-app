# Storybook answers the browser's requests with MSW, from the house mocks

**Status:** accepted. Decided by the owner on 21 December 2026 (ticket #408), after the cart build could not draw four whole-page stories.

A page that prices or loads in the browser (`fetch` through `apiRequest`) shows nothing in a story: Storybook serves no `/api/*` routes. The house mocks (`lib/api/resources/*/mock`) only feed server components. The cart page (#405) and checkout (#416) lost their whole-page stories to this. The `write-stories` rule forbids replacing `fetch` inside a story.

We considered:
- Stubbing `fetch` in each story. Forbidden by the story rules, and every story would carry its own hand-written JSON that drifts from the app.
- Running the real route handlers. They read the session cookie through `next/headers`, which a browser cannot import.

We chose:
- **Mock Service Worker** (`msw`, `msw-storybook-addon`), the worker script in `.storybook/public` (not the app's `public`).
- **One set of default handlers in `.storybook/handlers.ts`, on for every story.** Each calls the same resource module the route calls (`pricing`, `catalog`, `locations`, `account`) and answers in the `{ ok, data }` envelope. The signed-in shopper is the session store's user, where a route reads the cookie.
- **A story that needs another answer overrides one handler** with `msw.use(...)` in its `beforeEach` (a failed price, a failed address read). It does not write response JSON of its own.
- A new browser-side route a story needs gets its handler in `handlers.ts`, next to the route it copies.

Consequences:
- Stories and the app agree by construction: both end in the same mock.
- A handler is a thin copy of its route (schema, resource call, envelope). A route that gains a rule outside the resource module needs the same change in its handler.
- `node:crypto` is aliased in Storybook's Vite config to a Web Crypto stand-in, because the orders mock draws its order codes with it and the address mocks reach it through auth.
- The address-book mock keeps its state for the run; the preview's `beforeEach` resets it so every story starts from the seed.
