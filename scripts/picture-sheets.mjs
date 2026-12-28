// Draws the baseline pictures this branch changed onto sheets, before on the left and after on the right, each cut to the
// box that holds its changes, with a close-up below when they are thin, so a hundred can be looked at in a few minutes (docs/agents/checks.md). It judges nothing.
// Usage: node scripts/picture-sheets.mjs [since], from the repo root; `since` is a commit, by default where the branch left
// origin/master.     Self-check: scripts/picture-sheets.test.sh
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { chromium } from 'playwright';

const SHEET = { width: 1840, height: 1500 };
const PICTURES = '*__screenshots__/*.png';
const git = (...args) => execFileSync('git', args, { maxBuffer: 2 ** 28 });
const lines = (...args) => git(...args).toString().split('\n').filter(Boolean);

const since = process.argv[2] ?? git('merge-base', 'HEAD', 'origin/master').toString().trim();
const pictures = [
  ...lines('diff', '--name-status', '--no-renames', since, '--', PICTURES).map((line) => line.split('\t')),
  ...lines('ls-files', '--others', '--exclude-standard', '--', PICTURES).map((file) => ['A', file]),
];

/** In the page: adds one picture's tile and returns what its label says. */
async function addTile({ name, before, after }) {
  const [old, now] = await Promise.all([before, after].map(async (data) => data && createImageBitmap(await (await fetch(`data:image/png;base64,${data}`)).blob())));
  const width = Math.max(old?.width ?? 0, now.width);
  const height = Math.max(old?.height ?? 0, now.height);
  // Magenta stands where one of the two has no picture, so a change of size counts as a change.
  const draw = (image, x, y, w, h) => {
    const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
    const context = canvas.getContext('2d', { willReadFrequently: true });
    context.fillStyle = 'magenta';
    context.fillRect(0, 0, w, h);
    context.drawImage(image, -x, -y);
    return { canvas, pixels: () => context.getImageData(0, 0, w, h).data };
  };
  let [left, top, right, bottom, count] = [width, height, 0, 0, 0];
  const cells = new Map(); // How many changed pixels each 100x60 cell holds: the fullest one is the close-up.
  if (old) {
    const [a, b] = [old, now].map((image) => draw(image, 0, 0, width, height).pixels());
    for (let i = 0; i < a.length; i += 4) {
      // 8 of 255: under it is drawing noise, which would stretch the box over the whole picture.
      if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) <= 8) continue;
      const x = (i / 4) % width;
      const y = Math.floor(i / 4 / width);
      [left, top, right, bottom, count] = [Math.min(left, x), Math.min(top, y), Math.max(right, x + 1), Math.max(bottom, y + 1), count + 1];
      const cell = `${Math.floor(x / 100) * 100},${Math.floor(y / 60) * 60}`;
      cells.set(cell, (cells.get(cell) ?? 0) + 1);
    }
  }
  if (count === 0) [left, top, right, bottom] = [0, 0, width, height];
  else [left, top, right, bottom] = [Math.max(0, left - 16), Math.max(0, top - 16), Math.min(width, right + 16), Math.min(height, bottom + 16)];

  const scale = Math.min(440 / (right - left), 460 / (bottom - top), 4);
  const size = old && (old.width !== now.width || old.height !== now.height) ? `, ${old.width}x${old.height} is now ${now.width}x${now.height}` : '';
  let label = `${old ? `${count} px at ${left},${top}` : 'new'}${size}, drawn at ${Math.round(scale * 100)}%`;
  const tile = document.createElement('figure');
  tile.append(document.createElement('figcaption'));
  const show = (x, y, w, h, zoom) => {
    for (const image of [old, now].filter(Boolean)) {
      const { canvas } = draw(image, x, y, w, h);
      canvas.style.cssText = `width:${w * zoom}px;image-rendering:${zoom > 1 ? 'pixelated' : 'auto'}`;
      tile.append(canvas);
    }
  };
  show(left, top, right - left, bottom - top, scale);
  // Under 2% of the box changed: at this size the two look the same.
  if (count > 0 && scale < 3 && count < (right - left) * (bottom - top) * 0.02) {
    const [x, y] = [...cells].reduce((most, cell) => (cell[1] > most[1] ? cell : most))[0].split(',').map(Number);
    label += `, close-up at ${x},${y}`;
    show(x, y, 100, 60, 4);
  }
  tile.firstChild.textContent = `${name}: ${label}`;
  document.body.append(tile);
  return label;
}

const out = mkdtempSync(path.join(tmpdir(), 'picture-sheets-'));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: SHEET });
await page.setContent(`<style>
  body { margin: 0; padding: 8px; display: flex; flex-wrap: wrap; align-items: flex-start; align-content: flex-start; gap: 8px; background: #c33; font: 12px sans-serif }
  figure { max-width: 896px; box-sizing: border-box; margin: 0; padding: 4px; display: flex; flex-wrap: wrap; gap: 6px; background: #fff }
  figcaption { width: 0; min-width: 100%; overflow-wrap: anywhere }
</style>`);

let sheets = 0;
let onSheet = 0;
async function save() {
  if (onSheet > 0) await page.screenshot({ path: path.join(out, `${++sheets}.png`) });
  onSheet = 0;
}
for (const [status, file] of pictures) {
  if (status === 'D') {
    console.log(`removed  ${file}`);
    continue;
  }
  const before = status === 'A' ? null : git('show', `${since}:${file}`).toString('base64');
  const name = file.split('__screenshots__/')[1].replace('.stories.tsx', '').replace('-1-chromium-linux.png', '');
  const label = await page.evaluate(addTile, { name, before, after: readFileSync(file).toString('base64') });
  // The tile that no longer fits opens the next sheet.
  if (onSheet > 0 && (await page.evaluate(() => document.body.scrollHeight > innerHeight))) {
    await page.evaluate(() => { window.next = document.body.lastChild; window.next.remove(); });
    await save();
    await page.evaluate(() => document.body.replaceChildren(window.next));
  }
  onSheet += 1;
  console.log(`${status === 'A' ? 'new    ' : 'changed'}  ${file}  sheet ${sheets + 1}: ${label}`);
}
await save();
await browser.close();
console.log(`${pictures.length} picture(s) since ${since.slice(0, 8)}, on ${sheets} sheet(s) in ${out}`);
