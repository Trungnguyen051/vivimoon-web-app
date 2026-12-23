import { existsSync } from 'node:fs';
import path from 'node:path';

/**
 * The browser is served files from this checkout only. A worktree with no packages of its own finds the main folder's, whose
 * files the browser is then refused: "Failed to import test file .../setup-file.js". Unit tests run there without trouble.
 */
export default function ownPackages() {
  const root = path.join(import.meta.dirname, '..');
  if (!existsSync(path.join(root, 'node_modules/@storybook/addon-vitest'))) throw new Error(`Story tests need this worktree's own packages: run \`npm ci\` in ${root}`);
}
