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
          // Beside other builds a test takes 5-6 times as long: the slowest went from 2 s to 14 s with three runs side by side (#466).
          testTimeout: 20_000,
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
        // Found late (only the toast host imports it), Vite would pre-bundle it mid-run and reload, emptying the stories then running.
        optimizeDeps: { include: ['@base-ui/react/toast'] },
        test: {
          name: 'storybook',
          // Every file shares one browser frame and each test resizes it; in parallel they race.
          fileParallelism: false,
          globalSetup: ['./.storybook/own-packages.ts'],
          setupFiles: ['./.storybook/vitest.setup.ts'],
          // Pictures are compared only in CI, where the baselines are shot (ci.yml, `pictures`). Anywhere else a story
          // runs for its play function, accessibility and layout checks, and writes no picture.
          provide: { matchPictures: !!process.env.CI },
          browser: {
            enabled: true,
            headless: true,
            // The Storybook plugin turns file writes off unless asked; saving baselines needs them.
            // Bound to localhost, so nothing off this machine can write through it.
            api: { host: '127.0.0.1', allowWrite: true },
            // The outer window must fit the 1440 frame, or Vitest scales the frame down to fit it.
            // The zone is the shoppers': the CI runner is on UTC.
            // Hinting off gives Linux text the widths it has on a Mac: with it on, 19 stories wrapped a line more than the
            // frames the owner approved (the trial of 22 Dec 2026). The switch does nothing on macOS.
            // Playing with sound needs no real click here: without the autoplay switch the video stories fail on a Mac.
            // LANGUAGE is for the native date field alone: day first, as a shopper in Vietnam reads it, not Chromium's en-US
            // month first. On Linux the field follows this variable; a context's `locale` and `--lang` do not reach it.
            provider: playwright({ launchOptions: { args: ['--font-render-hinting=none', '--autoplay-policy=no-user-gesture-required'], env: { ...process.env, LANGUAGE: 'en_GB' } }, contextOptions: { viewport: { width: 1600, height: 4000 }, timezoneId: 'Asia/Ho_Chi_Minh' } }),
            instances: [{ browser: 'chromium', viewport: { width: 1440, height: 900 } }],
            // The default, 0.1, lets a flat grey move 26 levels of 255 unseen: the overlay went from 60% to 50% and 80 pictures kept the old one (#629).
            // 0.04 sees 11 levels. Up to 5 pixels may differ: the edge of a letter is not drawn the same every time (one pixel, run 52148162516).
            expect: { toMatchScreenshot: { comparatorName: 'pixelmatch', comparatorOptions: { threshold: 0.04, allowedMismatchedPixels: 5 } } },
          },
        },
      },
    ],
  },
});
