import { configDefaults, defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'node:path';
import { storybookTest } from '@storybook/addon-vitest/vitest-plugin';
import { playwright } from '@vitest/browser-playwright';

const alias = { '@': path.resolve(import.meta.dirname, '.') };

export default defineConfig({
  test: {
    projects: [
      {
        plugins: [react()],
        resolve: { alias },
        test: {
          name: 'unit',
          environment: 'jsdom',
          setupFiles: ['./vitest.setup.ts'],
          globals: true,
          // `.claude` holds the agent harness's worktrees — full checkouts of this repo nested
          // inside it. Collected, every test here runs twice: once against this tree and once
          // against whatever branch that worktree has out.
          exclude: [...configDefaults.exclude, '.claude/**'],
        },
      },
      {
        // Stories run in a real browser and each is compared against its stored screenshot.
        plugins: [storybookTest({ configDir: path.join(import.meta.dirname, '.storybook') })],
        resolve: { alias },
        test: {
          name: 'storybook',
          // Every file shares one browser frame and each test resizes it; in parallel they race.
          fileParallelism: false,
          setupFiles: ['./.storybook/vitest.setup.ts'],
          browser: {
            enabled: true,
            headless: true,
            // The Storybook plugin turns file writes off unless asked; saving baselines needs them.
            // Bound to localhost, so nothing off this machine can write through it.
            api: { host: '127.0.0.1', allowWrite: true },
            // The outer window must fit the 1440 frame, or Vitest scales the frame down to fit it.
            // Reduced motion: text first drawn while a pop-up scales open keeps those pixels after it stops, so the shot depended on the
            // machine's speed. The app's own rule (globals.css) turns the moves off. The zone is the shoppers': the CI runner is on UTC.
            provider: playwright({ contextOptions: { viewport: { width: 1600, height: 4000 }, reducedMotion: 'reduce', timezoneId: 'Asia/Ho_Chi_Minh' } }),
            instances: [{ browser: 'chromium', viewport: { width: 1440, height: 900 } }],
          },
        },
      },
    ],
  },
});
