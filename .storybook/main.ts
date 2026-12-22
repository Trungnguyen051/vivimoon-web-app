import type { StorybookConfig } from '@storybook/nextjs-vite';
import path from 'node:path';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  stories: ['../components/**/*.stories.tsx', '../features/**/*.stories.tsx', '../stories/**/*.stories.tsx'],
  addons: ['@storybook/addon-a11y', '@storybook/addon-vitest'],
  framework: '@storybook/nextjs-vite',
  // `.storybook/public` holds `mockServiceWorker.js` (from `npx msw init .storybook/public`), kept out of the app's own public folder.
  staticDirs: ['../public', './public'],
  // Vite found these only mid-run and reloaded the page, which broke React for that run
  // ("reading 'useMemo'", #370, #372). Listed, they are bundled before the first test.
  // `node:crypto` is aliased for the house mocks the MSW handlers run in the browser (`.storybook/node-crypto.ts`, #408).
  viteFinal: (config) => mergeConfig(config, {
    optimizeDeps: { include: ['embla-carousel-react', 'input-otp', 'react-hook-form', '@hookform/resolvers/zod'] },
    resolve: { alias: { 'node:crypto': path.resolve(import.meta.dirname, 'node-crypto.ts') } },
  }),
};

export default config;
