# Faults only an iPhone shows

Safari on an iPhone draws the page under its status bar too, above the page's own window. Nothing on a desktop has that strip: not Chromium, not Playwright's WebKit, not Storybook. Look in the simulator, then on a real phone.

## What Safari does up there (measured in #543, iOS 27.2)

- Safari fills the strip with the colour of the sticky or fixed element at the window's top. On some phones it does not, and the page shows through above the header; why is not known.
- **Anything `fixed` or `sticky` is cut at the window's top; ordinary page content is not.** A pinned strip, a shadow, a `::before` on the header and a taller header all failed.
- What works is an `absolute` element moved with the scroll: `above-window` in `app/globals.css`.
- **Never tie an accelerated animation (`translate`, `opacity`) to the page's height** (`scroll()` with a px range). Safari draws it
  outside the page and keeps the old height when the page gets shorter, so it is drawn in the wrong place while
  `getComputedStyle` is right (#573). A timeline on the element's own box (`view()`) has no such number. To see it: answer the
  quiz in the product list, or close its card, then scroll by finger.

## See the gap in the simulator

`$U` is a booted iPhone from `xcrun simctl list devices`; `$D` is your scratch directory. `localhost` in the simulator is this Mac.

1. Build the switch:
   `xcrun -sdk iphonesimulator clang -dynamiclib -fobjc-arc -framework UIKit -target arm64-apple-ios17.0-simulator -o $D/gap.dylib scripts/iphone-gap.m`
2. Start Safari with it, and wait about 9 s:
   `xcrun simctl terminate $U com.apple.mobilesafari; SIMCTL_CHILD_DYLD_INSERT_LIBRARIES=$D/gap.dylib xcrun simctl launch $U com.apple.mobilesafari`
3. `xcrun simctl openurl $U <address>`. Take the picture (`xcrun simctl io $U screenshot <file>`) once your server has logged the request and the page has settled: a fixed wait gave blank and half-scrolled pictures.

Prove the switch on a page without our fix: a sticky blue header over red, scrolled down. With it, red shows from 34 to 47pt, above the header. Safari started again without it fills the strip blue.

When done: `xcrun simctl shutdown $U`, and stop your server.

## On a real phone

`zsh scripts/phone-server.sh <worktree>` serves the site on this Wi-Fi, port 3453, and prints the address. Keep the PR a draft until the owner has tried it: it changes no picture, so by `checks.md` it would merge itself first.
