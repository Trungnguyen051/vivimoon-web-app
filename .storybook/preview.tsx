import type { Preview } from '@storybook/nextjs-vite';
import { utmAvo, mightyWings, beVietnamPro } from '../app/fonts';
import '../app/globals.css';
import { mswLoader } from 'msw-storybook-addon/csf3';
import { resetMockAddressesState } from '../lib/api/resources/account/mock';
import { resetMockAuthState } from '../lib/api/resources/auth/mock';
import { resetMockLoyaltyState } from '../lib/api/resources/loyalty/mock';
import { resetMockOrdersState } from '../lib/api/resources/orders/mock';
import { resetMockVouchersState } from '../lib/api/resources/vouchers/mock';
import { useSessionStore } from '../features/session/session-store';
import { handlers } from './handlers';
import { viewportOptions } from './viewports';

// Pop-ups portal out of the story's wrapper, so the font variables also go on <html>, as the root layout does (#276).
if (typeof document !== 'undefined') document.documentElement.classList.add(utmAvo.variable, mightyWings.variable, beVietnamPro.variable);

const preview: Preview = {
  parameters: {
    layout: 'fullscreen',
    viewport: { options: viewportOptions },
    a11y: {
      // 'error' fails the story on a violation; the addon's default, 'todo', only warns (#398).
      test: 'error',
      // Base UI parks hidden, focusable guard spans (`aria-hidden` + `tabindex=0`) around an open menu to keep focus inside it;
      // axe reads them as `aria-hidden-focus`. They are the library's, not ours, so they are left out of the scan, not the rule.
      context: { include: ['body'], exclude: ['[data-base-ui-focus-guard]'] },
    },
  },
  // Mock Service Worker answers the browser's `/api/*` requests from the house mocks (#408); a story overrides one in its `beforeEach`.
  // A received order adds to the loyalty mock's spend, so it starts from the seed in a loader: stories read the member in theirs, before `beforeEach` runs.
  loaders: [mswLoader(), () => resetMockLoyaltyState()],
  beforeEach: ({ msw }) => {
    // The address book and the session are shared by every story of a run: each story starts from the seed, signed out.
    resetMockAddressesState();
    // Account info saves into the identity mock (a name, a birthday that then locks): each story starts from the seed.
    resetMockAuthState();
    // A cancel, a received or a saved voucher code stays in the orders and vouchers mocks: each story starts from their seed too.
    resetMockOrdersState();
    resetMockVouchersState();
    useSessionStore.setState(useSessionStore.getInitialState(), true);
    localStorage.removeItem('vivimoon-signed-in');
    msw.use(...handlers);
  },
  decorators: [
    // The root layout puts the font variables on <html>; a story has no layout, so it gets them here.
    // `data-viewport` tells the screenshot test which frame the story selected (vitest.setup.ts).
    (Story, { globals }) => (
      <div
        data-viewport={globals.viewport?.value}
        className={`${utmAvo.variable} ${mightyWings.variable} bg-background p-6 font-sans text-foreground antialiased`}
      >
        <Story />
      </div>
    ),
  ],
};

export default preview;
