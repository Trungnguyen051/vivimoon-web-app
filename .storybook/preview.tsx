import type { Preview } from '@storybook/nextjs-vite';
import { utmAvo, mightyWings } from '../app/fonts';
import '../app/globals.css';

const preview: Preview = {
  parameters: { layout: 'fullscreen' },
  decorators: [
    // The root layout puts the font variables on <html>; a story has no layout, so it gets them here.
    (Story) => (
      <div className={`${utmAvo.variable} ${mightyWings.variable} bg-background p-6 font-sans text-foreground antialiased`}>
        <Story />
      </div>
    ),
  ],
};

export default preview;
