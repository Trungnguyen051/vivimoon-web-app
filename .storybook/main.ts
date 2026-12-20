import type { StorybookConfig } from '@storybook/nextjs-vite';
import { mergeConfig } from 'vite';

const config: StorybookConfig = {
  stories: ['../components/**/*.stories.tsx', '../features/**/*.stories.tsx', '../stories/**/*.stories.tsx'],
  addons: ['@storybook/addon-vitest'],
  framework: '@storybook/nextjs-vite',
  staticDirs: ['../public'],
  // Vite found these only mid-run and reloaded the page, which broke React for that run
  // ("reading 'useMemo'", #370, #372). Listed, they are bundled before the first test.
  viteFinal: (config) => mergeConfig(config, { optimizeDeps: { include: ['embla-carousel-react'] } }),
};

export default config;
