#!/usr/bin/env bash
# Self-check of picture-sheets.mjs, in a throwaway repo with one changed, one changed in two far corners, one resized, one new, one removed and one untouched picture.
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd)
work=$(mktemp -d)
cd "$work"
git init -q
shots=stories/__screenshots__/card.stories.tsx
mkdir -p "$shots"
# draw <name> <width> <height> <x of a 10px black square on white>
draw() {
  (cd "$here" && node --input-type=module -e "
    import { chromium } from 'playwright';
    const [file, width, height, x] = process.argv.slice(1);
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: +width, height: +height } });
    await page.setContent('<div style=\"position:absolute;left:' + x + 'px;top:40px;width:10px;height:10px;background:#000\">');
    await page.screenshot({ path: file });
    await browser.close();" "$work/$shots/$1-1-chromium-linux.png" "$2" "$3" "$4")
}
draw Moved 200 100 50 & draw Taller 200 100 50 & draw Gone 200 100 50 & draw Wide 1000 700 50 & draw Same 200 100 50 & wait
git add . && git -c user.name=test -c user.email=test@example.com commit -qm before
draw Moved 200 100 60 & draw Taller 200 114 50 & draw New 200 100 50 & draw Wide 1000 700 900 & wait
rm "$shots/Gone-1-chromium-linux.png"
out=$(node "$here/picture-sheets.mjs" HEAD)

fail() { echo "FAIL: $1"; echo "$out"; exit 1; }
grep -q 'Moved-1-chromium-linux.png  sheet 1: 200 px at 34,24, drawn at 400%$' <<< "$out" || fail "a changed picture is cut to its changes, with a margin of 16"
grep -q 'Wide-1-chromium-linux.png  sheet 1: 200 px at 34,24, drawn at 49%, close-up at 0,0$' <<< "$out" || fail "a thin change gets a close-up of its fullest spot"
grep -q 'Taller-1-chromium-linux.png  sheet 1: 2800 px at 0,84, 200x100 is now 200x114' <<< "$out" || fail "a change of size counts as a change"
grep -q '^new  .*New-1-chromium-linux.png  sheet 1: new' <<< "$out" || fail "a picture git does not track yet is shown"
grep -q '^removed  .*Gone-1-chromium-linux.png$' <<< "$out" || fail "a removed picture is listed"
! grep -q 'Same' <<< "$out" || fail "an untouched picture stays out"
grep -q '^5 picture(s) since HEAD, on 1 sheet(s) in ' <<< "$out" || fail "the count and the folder are printed"
[ -s "${out##* in }/1.png" ] || fail "the sheet is written"
echo "picture-sheets OK"
