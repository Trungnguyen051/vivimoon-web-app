# What page and component transitions can be built on

Research for issue #309 (map: #305). Captured 2026-12-16.

**Question:** what can page and component transitions be built on in this app (Next.js 16.3.1, React 19.2.8, Base UI 1.9.0, tw-animate-css) without a new dependency, and where does that run out?

**Short answer:** React `<ViewTransition>` plus CSS covers page transitions, shared-element morphs, Suspense reveals and directional slides with no new dependency. Base UI's own CSS-transition hooks plus tw-animate-css cover dialogs, drawers and popovers. The Web Animations API covers fly-to-cart. The built-in stack runs out at interruptible, gesture-driven or spring-physics motion; that is the only case for Motion, and nothing in the current question needs it.

## How to read this file

Each claim carries its source. Three kinds of evidence, in falling order of trust:

- **[local]** read directly from this repo's `node_modules` or from the npm registry / MDN browser-compat-data JSON on 2026-12-16.
- **[doc]** a first-party documentation page, read through a fetch tool that summarises the page. Quotes are as that tool returned them; re-open the link before relying on exact wording.
- **[inference]** my reasoning from the above, not stated by any source.

Section 8 lists what could not be verified.

## 1. React `<ViewTransition>`: status and what this repo ships

| Fact | Evidence |
| --- | --- |
| `<ViewTransition>` became stable in React 19.3.0, released 2026-09-09. The secondary blog claim is **confirmed**. | [doc] [React 19.3 post](https://react.dev/blog/2026/09/09/react-19-3): "in 19.3 it's stable and ready to use"; [react.dev/versions](https://react.dev/versions) lists v19.3.0, September 9, 2026. |
| `react@19.3.1` (npm `latest`) exports `ViewTransition` and `addTransitionType` without a prefix. | [local] `unpkg.com/react@19.3.1/cjs/react.production.js`; `npm view react dist-tags`. |
| This repo pins `react` and `react-dom` at **19.2.8**. That package exports **neither** `ViewTransition` nor `addTransitionType`. | [local] `package.json`; `node_modules/react/cjs/react.production.js` has no such export. |
| The API is still available to app code, because the App Router does not use the installed React. Next 16.3.1 bundles its own copy, version `19.3.0-canary-cbb046ab-20260731`, which exports both, and aliases `react` to it. | [local] `node_modules/next/dist/compiled/react/cjs/react.production.js`; `node_modules/next/dist/build/create-compiler-aliases.js` line 288. Bundled guide: "The App Router uses React canary releases ... You do not need to install `react@canary` yourself." |
| No config flag is needed. `next.config.ts` is empty and the guide says "View transitions work in the App Router with no configuration." | [local] `node_modules/next/dist/docs/01-app/02-guides/view-transitions.md`. |
| `<Link transitionTypes>` was added in Next 16.2.0; `router.push` and `router.replace` take the same option. | [local] `.../02-components/link.md` version table; `.../04-functions/use-router.md`. |

### The catch: tests and types use the installed React, not Next's copy

- Vitest and Storybook resolve `react` from `node_modules`, which is 19.2.8. A component that renders `<ViewTransition>` gets `undefined` there and will fail to render. [local: `vitest.config.mts` has no React alias; inference on the failure]
- `@types/react` is 19.2.18, where `ViewTransition` is declared only in `canary.d.ts`, not `index.d.ts`. Nothing in `next-env.d.ts` or `tsconfig.json` references `react/canary`, so `import { ViewTransition } from 'react'` is likely a type error today. [local for the files; the type error itself was not run]
- `@types/react@19.3.4` declares it in `index.d.ts`. [local: unpkg]

**Consequence:** the first ticket that uses `<ViewTransition>` should bump `react`, `react-dom` to 19.3.x and `@types/react` to 19.3.x. This is a version bump of existing dependencies, not a new one, and Next's peer range (`^19.0.0`) allows it. [local: `next/package.json` peerDependencies]

## 2. Browser support

`<ViewTransition>` sits on the browser View Transition API, and React uses the newer parts of it (transition types and `view-transition-class`). First supporting versions, from [MDN browser-compat-data](https://github.com/mdn/browser-compat-data) v8.1.13 [local]:

| Feature | Chrome / Edge | Safari (macOS and iOS) | Firefox (desktop and Android) |
| --- | --- | --- | --- |
| `document.startViewTransition(callback)` | 111 | 18.0 (2024-09-16) | 144 (2025-10-14) |
| `startViewTransition({ update, types })`, the form React needs | 125 (2024-05-14) | 18.2 (2024-12-11) | **147 (2026-01-13)** |
| `view-transition-class` | 125 | 18.2 | 144 |
| `:active-view-transition-type()` | 125 | 18.2 | 147 |
| Cross-document `@view-transition` (not used by React) | 126 | see MDN | 162 |

- MDN marks `startViewTransition` and `view-transition-class` "Baseline 2025, newly available ... since October 2025". [doc] [MDN startViewTransition](https://developer.mozilla.org/en-US/docs/Web/API/Document/startViewTransition), [MDN view-transition-class](https://developer.mozilla.org/en-US/docs/Web/CSS/view-transition-class)
- So the practical floor for typed (directional) transitions is Chrome 125, Safari 18.2, Firefox 147. The Vercel skill says "Firefox 144+"; the compat data says the `types` option arrived in 147. Trust the compat data. [local vs doc]
- Below the floor nothing breaks: "Without browser support, your application works normally; the transitions do not animate." [local: bundled guide]
- Safari: the bundled guide warns "Some animations may behave differently in Safari" and gives no detail. No primary source I found lists the differences. Treat as: test on real Safari.

## 3. Known limits

### What activates it

- Only Transitions, `<Suspense>` and `useDeferredValue` activate it; a plain `setState` does not. Route navigations are Transitions, so they qualify. [doc] [ViewTransition reference](https://react.dev/reference/react/ViewTransition); [local: bundled guide]
- `flushSync` in the middle skips the animation. [doc: same]
- Enter and exit fire only if the `<ViewTransition>` is the first thing inserted or deleted in the Transition, so it must sit before any DOM node in its subtree. [doc: same; Vercel skill]
- Never call `document.startViewTransition` yourself; React interrupts any other running view transition. [doc: same]

### Not interruptible, and blocks input

- One transition at a time. React waits for the running one, and updates that arrive meanwhile are batched ("A→B→C→D becomes B→D"). [doc: React reference; [Vercel skill troubleshooting](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-view-transitions/references/troubleshooting.md)]
- The `::view-transition` overlay "sits above all other page content" [doc: [MDN Using the View Transition API](https://developer.mozilla.org/en-US/docs/Web/API/View_Transition_API/Using)] and captures pointer events. The bundled guide's fix is `::view-transition { pointer-events: none; }`, with the caveat that "hit-testing still skips named participants ... so keep transitions short". [local]
- Scrolling stalls during a transition, because the snapshots do not scroll: "a browser limitation, not fixable in React". [doc: Vercel skill troubleshooting]

### Suspense

- React waits for data and CSS before animating, and "up to 500 ms for new fonts and visible images". [doc: React reference]
- A new Suspense boundary shows its fallback first, then the reveal animates as a separate transition that carries no navigation type. Reveal animations must use plain string `enter`/`exit`, not a type map. [doc: React reference; Vercel skill troubleshooting]
- `loading.tsx` is an implicit Suspense boundary and can host the skeleton's exit animation. [doc: [Vercel skill, nextjs.md](https://github.com/vercel-labs/agent-skills/blob/main/skills/react-view-transitions/references/nextjs.md)]

### Shared-element morph: product card to product page

- Wrap the card image and the product-page hero in `<ViewTransition name="product-<id>">`. No CSS is needed for the default morph. [local: bundled guide, step 1]
- **The destination must render in the same commit as the navigation.** "The morph plays when the destination content renders in the same commit as the navigation, which is the case with prefetched (cached) pages. If the destination suspends into a fallback first, no pair forms." [local: bundled guide]. For a dynamic product page that means `prefetch={true}` on the link and cached data for the hero; dev mode does not prefetch, so verify in a production build. [doc: Vercel skill, nextjs.md]
- A name may be mounted only once in the whole app. A product shown twice on one page (a grid plus a "recently viewed" rail, or a card plus a quick-add dialog) throws "There are two `<ViewTransition name=%s>` components with the same name mounted at the same time". Put the name in the specific consumer or make it conditional. [doc: React reference troubleshooting; Vercel skill]
- No pair forms if either side is outside the viewport; it falls back to plain enter/exit. [doc: React reference]
- With `default="none"`, keep an explicit `share`, or the pair silently stops morphing. [local: bundled guide]
- A page-level fade running at the same time dissolves the image mid-morph. [doc: Vercel skill troubleshooting]
- It animates a snapshot image, not live elements, so text or aspect-ratio changes inside the morph can look stretched; the guide hides this with a short blur keyframe. [local: bundled guide; doc: React reference caveat]

### Directional transitions

- `transitionTypes={['nav-forward']}` on `<Link>`, then a `<ViewTransition enter={{...}} exit={{...}}>` keyed by type. Direction is not automatic; each link declares it. [local: bundled guide, step 3]
- The wrapper goes in each `page.tsx`, never the layout: "Layouts persist across navigations, so enter and exit never fire there." A layout-level wrapper around `{children}` also silently disables page-level ones. [local: bundled guide; doc: Vercel skill, nextjs.md]
- Browser back, forward and swipe carry no type, so the directional slide does not play. [local: bundled guide]

### Sticky header

- Give the header its own `viewTransitionName` and set its group to `animation: none; z-index: 100`, with `display: none` on the old snapshot. Otherwise it slides with the page. [local: bundled guide, "Anchoring the header"]
- `backdrop-filter` blur on a header flickers during transitions; the Vercel skill ships a CSS workaround. [doc: Vercel skill troubleshooting]
- A named header is skipped by hit-testing while a transition runs, so clicks on it are briefly dead. [local: bundled guide]

### Dialogs and popovers

- An open popover is captured in the root snapshot and flickers when a background transition settles; the fix is a real `view-transition-name` on it. A named popover then takes dead clicks mid-transition, which can read as an outside-click and close it. [doc: Vercel skill troubleshooting]
- Opening or closing a Base UI dialog is a plain state change, not a Transition, so `<ViewTransition>` does not animate it. That is fine: see section 4. [inference from the activation rule]
- MDN does not describe how view transitions interact with the top layer (`<dialog>`, popovers). Not verified.

### Reduced motion

- React does nothing by default: "React doesn't automatically disable animations for this case." [doc: React reference]
- The bundled guide's blanket rule sets `animation-duration: 0s !important` on `::view-transition-old(*)`, `-new(*)` and `-group(*)` under `@media (prefers-reduced-motion: reduce)`. It notes a finer option: keep fades, drop movement. [local]

## 4. Component transitions without a new dependency

- Base UI popups (dialog, drawer, popover, menu) expose `data-starting-style` and `data-ending-style` for CSS transitions, and `data-open` / `data-closed` for CSS animations. Base UI waits for the animation to end before unmounting. It recommends transitions "because a transition can be smoothly cancelled midway". [doc] [Base UI animation handbook](https://base-ui.com/react/handbook/animation)
- tw-animate-css supplies Tailwind v4 enter/exit utility classes and the `accordion-down`, `accordion-up`, `caret-blink` animations. It is pure CSS. [local: `node_modules/tw-animate-css/README.md`]
- So exit animations for overlays, the usual reason to reach for a library, are already solved here. [inference]

## 5. What Motion adds

Motion is `motion` on npm, v15.0.3, peer `react ^18 || ^19`. [local: npm]

| Adds | Source |
| --- | --- |
| Interruptible layout animations (`layout`, `layoutId`): direction can change mid-animation. View transitions cannot: interrupting one "will snap the animation to the end before starting the next one". | [doc] [Motion layout animations](https://motion.dev/docs/react-layout-animations) |
| Animates the real elements, so the page stays interactive and scroll during the animation is handled. | [doc: same] |
| Several elements may share a `layoutId`; view-transition names must be unique. | [doc: same] |
| Springs, gestures (drag, hover, tap), `AnimatePresence` exit animations. | [doc: same; [bundle-size page](https://motion.dev/docs/react-reduce-bundle-size)] |

**Bundle cost**, Motion's own figures [doc: [Reduce bundle size](https://motion.dev/docs/react-reduce-bundle-size)]:

- `motion` component: "around 33kb" initial.
- `m` + `LazyMotion`: "just over 5kb" initial, then +24kb for `domAnimation` or +38kb for `domMax` (needed for layout animations).
- `useAnimate`: mini 3.3kb, hybrid 23kb.

**Coexistence with view transitions:**

- Motion ships `AnimateView` (`motion/react-animate-view`), built on React's `<ViewTransition>` and Motion's mini `animate()`. It adds springs and JS-configured timing to view transitions, and is free. It "requires React and React DOM 19.3 or later". [doc] [Motion AnimateView](https://motion.dev/docs/react-animate-view)
- Motion's own guidance on the split: view transitions "are best suited for page-level transitions (route changes, full-view swaps)"; layout animations are "a far better candidate for micro-interactions where responsiveness matters". [doc: same]
- So the two do not conflict: view transitions own navigation, Motion would own in-page interactive motion. [inference]
- Motion's limits: no layout animation on `display: inline` or SVG; scale distortion on children unless they also get `layout`. [doc: layout animations page]
- With Base UI, Motion needs extra wiring: controlled `open`, `keepMounted` on the portal, the `render` prop, and a manual `unmount()`. [doc: Base UI animation handbook]

## 6. GSAP and anime.js

- **GSAP** is free including all former paid plugins, under a proprietary Webflow licence (not MIT) that bars use in competing visual animation builders. Its `Flip` plugin does state-to-state layout animation. It is imperative, with no React component model or unmount handling. [doc] [GSAP pricing](https://gsap.com/pricing/), [standard licence](https://gsap.com/community/standard-license/), [Flip](https://gsap.com/docs/v3/Plugins/Flip/)
- **anime.js** v4 is used in React through `createScope()` inside `useEffect()` with a manual `revert()`. Its docs show no component API, exit-on-unmount or route-transition support. [doc] [anime.js: using with React](https://animejs.com/documentation/getting-started/using-with-react/)
- Their strengths are timelines, scroll-driven sequences and SVG or text effects. A storefront with page transitions, overlay motion and one fly-to-cart needs none of them. **Neither offers anything this storefront needs.** [inference]

## 7. Fly-to-cart: Web Animations API or a library

- `Element.animate()` is "Baseline, widely available ... since March 2020" (Chrome 36, Firefox 48, Safari 13.1). `Animation.finished`, the promise to await before removing the flying clone, is Chrome 84, Firefox 63, Safari 13.1. [doc: [MDN Element.animate](https://developer.mozilla.org/en-US/docs/Web/API/Element/animate); local: browser-compat-data]
- The recipe is small: clone the product image, position it fixed at the source rect, `animate()` its transform to the cart icon's rect, remove it on `finished`. Skip it when `matchMedia('(prefers-reduced-motion: reduce)')` matches. [inference]
- `<ViewTransition>` is the wrong tool here. A shared morph needs one side deleted and the other inserted, but the product image stays put. It also freezes hit-testing on named elements and batches rapid repeats, which is bad for a button people press several times. [inference from section 3]
- A library adds nothing a two-point flight needs. Motion's mini `animate()` (3.3kb) is itself a thin layer over the same API. [doc: Motion bundle-size page; inference]

**Answer: Web Animations API, no library.**

## 8. Could not verify

- **Browser back and shared morphs.** The React reference says "React will skip animations from popstate and animations won't run for the back button" unless the router uses the Navigation API. The bundled Next guide says that on browser back "the shared element morph from Step 1 still applies". These disagree, and I did not run the app to see which holds in Next 16.3.1. Needs a five-minute check in a production build.
- **Safari and Firefox behaviour differences** beyond version numbers. No primary source lists them.
- **Top-layer interaction** (native `<dialog>`, popovers) with view transitions. Not covered by MDN's guide; the dialog and popover notes above come only from the Vercel skill.
- **The type error and the test failure in section 1.** Derived from reading the installed files; neither `tsc` nor a test was run, since the task forbade changing application code.
- **Motion `AnimateView` inside the App Router.** It requires React 19.3 and Next bundles a 19.3.0 canary, so it should work, but this was not tried. Its bundle size is not published.
- **Motion's bundle figures** are the vendor's own; not measured independently. No size figures were found for GSAP or anime.js.
- **`AnimatePresence` across App Router route changes** is widely reported as unreliable; no primary source confirms or denies it.
- Pages marked [doc] were read through a summarising fetch tool, so quoted wording may differ slightly from the live page.

## 9. Recommendation

**Build on, with no new dependency:**

1. **Page transitions, product-card morph, Suspense reveals, directional slides:** React `<ViewTransition>` with CSS in `globals.css`, following the four patterns in the bundled guide. First step is bumping `react`, `react-dom` and `@types/react` to 19.3.x so tests and types see the API.
2. **Dialogs, drawers, popovers, menus:** Base UI's `data-starting-style` / `data-ending-style` with CSS transitions, plus tw-animate-css utilities.
3. **Fly-to-cart:** `Element.animate()` on a cloned image.
4. **Reduced motion:** one global `prefers-reduced-motion` rule for view transitions, and a `matchMedia` guard on the fly-to-cart.

**Where that runs out:**

- Anything the user can interrupt or drive: view transitions cannot be reversed mid-flight, block scrolling and briefly swallow clicks on named elements. Keep them at 400ms or less.
- Browser back does not get the directional slide, and may not get the morph.
- The morph needs the product page prefetched and its hero data cached; otherwise it degrades to a fade.
- Browsers older than Chrome 125, Safari 18.2 and Firefox 147 get no animation at all (the site still works).
- Snapshot morphs can stretch content whose aspect ratio changes.

**The one case that justifies Motion:** an interaction that must stay responsive while it animates, meaning drag or swipe gestures (a swipeable product gallery, a drag-to-dismiss cart drawer) or layout animations the user can interrupt (rapid filter toggling that reflows the product grid). If that appears, add `m` + `LazyMotion` for that component only, and leave navigation on view transitions. Nothing in the present scope needs it.
