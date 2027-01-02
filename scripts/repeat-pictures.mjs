// Draws the pictures of some story files again and again, and prints one line per drawing: the first 10 digits of its hash, its story.
// A steady picture has one hash, whatever its baseline says. Run by tap-repeat.yml on CI's Linux runners, the only place baselines are drawn.
// STORIES: the story files, with spaces between. MINUTES: no new round starts after this long. SHARD (`2/4`): inside that whole
// batch of ci.yml, because what was drawn before a story can change its picture; without it, the story files alone.
// Leaves `drawings/`: the lines, and each different drawing once.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const { STORIES = '', MINUTES = '6', SHARD, MACHINE = '1' } = process.env;
const stories = STORIES.split(/\s+/).filter(Boolean);
const wrong = stories.filter((file) => !file.endsWith('.stories.tsx') || !existsSync(file));
if (stories.length === 0 || wrong.length > 0) {
  console.error(wrong.length > 0 ? `no such story file: ${wrong.join(', ')}` : 'name the story files in STORIES');
  process.exit(1);
}

const SHOTS = '.vitest-attachments';
const SUFFIX = '-reference-chromium-linux.png';
mkdirSync('drawings', { recursive: true });
const end = Date.now() + Number(MINUTES) * 60_000;
let drawn = 0;
do {
  // With no baseline every round draws afresh and saves what it drew.
  for (const dir of [SHOTS, ...stories.map((file) => path.join(path.dirname(file), '__screenshots__', path.basename(file)))]) rmSync(dir, { recursive: true, force: true });
  const { stdout, stderr } = spawnSync('npx', ['vitest', 'run', '--project', 'storybook', ...(SHARD ? [`--shard=${SHARD}`] : stories)], { encoding: 'utf8', maxBuffer: 1 << 28 });
  const before = drawn;
  for (const file of stories) {
    const dir = path.join(SHOTS, file);
    for (const shot of existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith(SUFFIX)) : []) {
      const picture = readFileSync(path.join(dir, shot));
      const hash = createHash('sha256').update(picture).digest('hex').slice(0, 10);
      const story = shot.slice(0, -SUFFIX.length);
      const line = `${hash}\t${file} > ${story}`;
      console.log(line);
      appendFileSync(`drawings/${MACHINE}.txt`, `${line}\n`);
      writeFileSync(`drawings/${path.basename(file, '.stories.tsx')}-${story}-${hash}.png`, picture);
      drawn++;
    }
  }
  if (drawn === before) {
    // A batch holds only some of the story files; alone, no drawing is a fault.
    if (SHARD && drawn === 0) { console.log(`batch ${SHARD} holds none of them`); break; }
    console.error(`a round drew nothing:\n${`${stdout}${stderr}`.slice(-3000)}`);
    process.exit(1);
  }
} while (Date.now() < end);
