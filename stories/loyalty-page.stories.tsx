import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { expect, screen, userEvent, waitFor, within } from 'storybook/test';
import { http } from 'msw';
import { fail, LOOKED_UP_AT, sentCode } from '@/.storybook/handlers';
import { holdCountdown } from '@/.storybook/hold-countdown';
import { LoyaltyView } from '@/app/[locale]/loyalty/loyalty-view';
import { mockLoyalty } from '@/lib/api/resources/loyalty/mock';
import { useSessionStore } from '@/features/session/session-store';
import { getDictionary } from '@/lib/i18n/dictionaries';
import { fill } from '@/lib/i18n/fill';
import { LG_UP } from '@/lib/utils/breakpoints';

const dict = getDictionary('vi');
const t = dict.loyaltyLookup;

/** Seeded phones: a guest with 6.250.000₫, as the frames draw; a Vilenser and an SVip Vilenser member; one with no delivered order. */
const PHONES = { vip: '0938123123', vilenser: '0912345678', svip: '0987654321', none: '0977000111' };

/**
 * The Loyalty Lookup page under the route's own padding. The lookup, the code request and the code check are answered by Mock
 * Service Worker from the house mocks (`.storybook/handlers.ts`): a story types a phone, and the code that was sent. Desktop
 * `972:5076` (form), `1007:622` (filled), `1007:1778` and `1007:2635` (pop-up), `1007:3305` (result); phone `1139:11805`,
 * `1140:11944`, `2301:66366`, `2301:66394`, `1140:12757`. The member club closes every page: reasons, tier
 * table, moments, testimonials, banner and FAQ.
 *
 * @summary The loyalty lookup page from an empty form to its result, at 1440 and 375.
 */
const meta = {
  title: 'Lookups/LoyaltyPage',
  component: LoyaltyView,
  // a11y: 'todo' until the owner rules on the Figma colour contrast (docs/reports/a11y-design-violations.md D1, D2, D3, D4, D11, D12); remove it once fixed.
  parameters: { a11y: { test: 'todo' }, nextjs: { appDirectory: true, navigation: { pathname: '/vi/loyalty' } } },
  /** `-m-6` undoes the preview's padding: the hero's band runs edge to edge. */
  decorators: [(Story) => <div className="-m-6 flex min-h-[720px] flex-col"><Story /></div>],
  beforeEach: () => holdCountdown(),
  args: {
    own: null,
    locale: 'vi',
    club: await mockLoyalty.club(),
    dict: { loyaltyLookup: t, loyaltyClub: dict.loyaltyClub, auth: dict.auth, tiers: dict.tiers, accountMenu: { topTier: dict.accountMenu.topTier }, close: dict.common.close, invalidPhone: dict.checkout.errors.invalidPhone, carousel: { previous: dict.common.previousSlide, next: dict.common.nextSlide, goToSlide: dict.common.goToSlide, carousel: dict.common.carousel, slide: dict.common.slide } },
  },
} satisfies Meta<typeof LoyaltyView>;

export default meta;
type Story = StoryObj<typeof meta>;

const at = (viewport: 'desktop' | 'mobile') => ({ globals: { viewport: { value: viewport } } });
const phoneField = () => screen.getByRole('textbox', { name: dict.auth.phone });
const noSidewaysScroll = () => expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(window.innerWidth);

async function fillPhone(phone: string) {
  await userEvent.type(phoneField(), phone);
}
/** To the code pop-up, which portals out of the story's canvas. */
async function toCode(phone: string) {
  await fillPhone(phone);
  await userEvent.click(screen.getByRole('button', { name: t.submit }));
  await screen.findByRole('dialog', { name: dict.auth.code.title });
  await waitFor(() => expect(screen.getByLabelText(dict.auth.otpCode)).toHaveFocus());
}
async function typeCode(code: string) {
  await userEvent.type(screen.getByLabelText(dict.auth.otpCode), code);
  await userEvent.click(screen.getByRole('button', { name: dict.auth.code.submit }));
}
/** The card's and the panel's words; the names and minimum spends drawn on the track are not counted. */
async function showsResult(texts: string[]) {
  // In the result: the club under it names every tier too.
  const region = within(screen.getByRole('region', { name: t.result }));
  for (const text of texts) await expect(region.getByText(text, { ignore: '[aria-hidden] *' })).toBeVisible();
  await expect(screen.getByText('Cập nhật lúc 09:30 · 12/11/2026')).toBeVisible();
  // "Tải lại" is blue Body 18 on desktop, gold Body 12 with its 14px icon on a phone.
  const reload = screen.getByRole('button', { name: t.reload });
  const { color, fontSize } = getComputedStyle(reload);
  const icon = reload.querySelector('svg')!.getBoundingClientRect().width;
  await expect([color, fontSize, icon]).toEqual(window.matchMedia(LG_UP).matches ? ['rgb(8, 144, 255)', '18px', 0] : ['rgb(153, 126, 79)', '12px', 14]);
}
/** The whole flow, to the result under the form. */
async function toResult(phone: string, greeting: string, texts: string[]) {
  await toCode(phone);
  await typeCode(sentCode);
  const heading = await screen.findByRole('heading', { level: 2, name: greeting });
  await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  await expect(heading).toHaveFocus();
  await showsResult([phone, ...texts]);
  await noSidewaysScroll();
}

const form: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('heading', { level: 1, name: t.title })).toBeVisible();
    await expect(canvas.getByRole('button', { name: t.submit })).toBeEnabled();
    await noSidewaysScroll();
  },
};
/** @summary Use for the page as it opens at 1440 (`972:5076`): the button is gold before anything is typed, as drawn. */
export const FormDesktop: Story = { ...at('desktop'), ...form };
/** @summary Use for the page as it opens on a phone (`1139:11805`). */
export const FormMobile: Story = { ...at('mobile'), ...form };

const filled: Story = {
  play: async () => {
    await fillPhone(PHONES.vip);
    await expect(phoneField()).toHaveValue('0938 123 123');
  },
};
/** @summary Use for a typed phone at 1440 (`1007:622`), grouped as the sign-in pop-up's field groups it. */
export const FilledDesktop: Story = { ...at('desktop'), ...filled };
/** @summary Use for a typed phone on a phone (`1140:11944`). */
export const FilledMobile: Story = { ...at('mobile'), ...filled };

const invalid: Story = {
  play: async ({ canvas }) => {
    await fillPhone('09381');
    await userEvent.click(canvas.getByRole('button', { name: t.submit }));
    const line = canvas.getByRole('alert');
    await expect(line).toHaveTextContent(dict.checkout.errors.invalidPhone);
    await expect(getComputedStyle(line).color).toBe('rgb(212, 46, 46)');
  },
};
/** @summary Use for a number that is not a Vietnamese mobile at 1440: refused before a code is sent. No frame draws it. */
export const InvalidDesktop: Story = { ...at('desktop'), ...invalid };
/** @summary Use for a number that is not a Vietnamese mobile on a phone. */
export const InvalidMobile: Story = { ...at('mobile'), ...invalid };

const codePopup: Story = {
  play: async () => {
    await toCode(PHONES.vip);
    await expect(screen.getByText(/0938 123 123/)).toBeVisible();
    await expect(screen.getByRole('button', { name: dict.auth.code.submit })).toBeDisabled();
  },
};
/** @summary Use for the code pop-up over the page at 1440 (`1007:1778`): the sign-in pop-up's code step, centred. */
export const CodeDesktop: Story = { ...at('desktop'), ...codePopup };
/** @summary Use for the code pop-up on a phone (`2301:66366`): centred too, not a bottom sheet. */
export const CodeMobile: Story = { ...at('mobile'), ...codePopup };

const wrongCode: Story = {
  play: async () => {
    await toCode(PHONES.vip);
    // As drawn, unless that happens to be the code that was sent.
    await typeCode(sentCode === '482913' ? '482914' : '482913');
    await expect(await screen.findByText(fill(dict.auth.code.wrongCode.other, { count: 4 }))).toBeVisible();
    const line = screen.getByRole('alert');
    // Body 12 on a phone and Body 14 on desktop, beside a 20px icon.
    const { fontSize, lineHeight } = getComputedStyle(line);
    const iconWidth = getComputedStyle(line.querySelector('svg')!).width;
    await expect([fontSize, lineHeight, iconWidth]).toEqual(window.matchMedia(LG_UP).matches ? ['14px', '20px', '20px'] : ['12px', '16px', '20px']);
    // The button is off while the code is checked, and the browser takes its focus a frame later or not at all: settle it for the picture.
    (document.activeElement as HTMLElement).blur();
    await expect(document.body).toHaveFocus();
  },
};
/** @summary Use for a wrong code at 1440 (`1007:2635`): the tries left, and the pop-up stays. */
export const WrongCodeDesktop: Story = { ...at('desktop'), ...wrongCode };
/** @summary Use for a wrong code on a phone (`2301:66394`). */
export const WrongCodeMobile: Story = { ...at('mobile'), ...wrongCode };

const result: Story = {
  play: async () => toResult(PHONES.vip, 'Xin chào, Minh Anh', ['Nguyễn Minh Anh', '03/2025', 'Vip Vilenser', '6.250.000₫']),
};
/** @summary Use for the result at 1440 (`1007:3305`): greeting, when it was read, "Tải lại", Vip Vilenser card and spend panel. */
export const ResultDesktop: Story = { ...at('desktop'), ...result };
/** @summary Use for the result on a phone (`1140:12757`). */
export const ResultMobile: Story = { ...at('mobile'), ...result };

const vilenser: Story = {
  play: async () => toResult(PHONES.vilenser, 'Xin chào, Nguyễn Thị Mai', ['Nguyễn Thị Mai', 'Vilenser', '2.150.000₫']),
};
/** @summary Use for a Vilenser's result at 1440; no frame draws this card (designer gap). */
export const VilenserDesktop: Story = { ...at('desktop'), ...vilenser };
/** @summary Use for a Vilenser's result on a phone. */
export const VilenserMobile: Story = { ...at('mobile'), ...vilenser };

const svip: Story = {
  play: async () => toResult(PHONES.svip, 'Xin chào, Trần Khánh Linh', ['Trần Khánh Linh', 'SVip Vilenser', '12.000.000₫']),
};
/** @summary Use for the top tier's result at 1440; no frame draws this card (designer gap). */
export const SvipVilenserDesktop: Story = { ...at('desktop'), ...svip };
/** @summary Use for the top tier's result on a phone. */
export const SvipVilenserMobile: Story = { ...at('mobile'), ...svip };

const noOrder: Story = {
  play: async () => {
    await toResult(PHONES.none, 'Xin chào', ['Thường', '0₫']);
    await expect(screen.queryByText(t.card.name)).not.toBeInTheDocument();
    await expect(screen.queryByText(t.card.memberSince)).not.toBeInTheDocument();
  },
};
/** @summary Use for a phone with no delivered order at 1440: Thường, 0₫ and the phone only, not an error. */
export const NoDeliveredOrderDesktop: Story = { ...at('desktop'), ...noOrder };
/** @summary Use for a phone with no delivered order on a phone. */
export const NoDeliveredOrderMobile: Story = { ...at('mobile'), ...noOrder };

/** The house mock's Vilenser member (`content/mock/users.ts`), signed in, with their own result as the page's server read gives it. */
const MAI = { id: 'u-001', name: 'Nguyễn Thị Mai', phone: PHONES.vilenser };
const ownResult: Story = {
  loaders: [async () => ({ own: { ...(await mockLoyalty.ownLookup(MAI.id))!, updatedAt: LOOKED_UP_AT } })],
  // The preview signs every story out again.
  beforeEach: () => useSessionStore.setState({ user: MAI, status: 'authenticated' }),
  render: (args, { loaded }) => <LoyaltyView {...args} own={loaded.own} />,
};
const own: Story = {
  ...ownResult,
  play: async () => {
    await expect(screen.getByRole('heading', { level: 2, name: 'Xin chào, Nguyễn Thị Mai' })).toBeVisible();
    await showsResult([PHONES.vilenser, 'Vilenser', '2.150.000₫']);
    await expect(phoneField()).toHaveValue('');
    await noSidewaysScroll();
  },
};
/** @summary Use for a signed-in member at 1440: their own result as the page opens (note `1290:28058`), the form above still empty for another number. */
export const OwnResultDesktop: Story = { ...at('desktop'), ...own };
/** @summary Use for a signed-in member's own result on a phone. */
export const OwnResultMobile: Story = { ...at('mobile'), ...own };

const reloadFailed: Story = {
  ...ownResult,
  play: async ({ msw }) => {
    msw.use(http.post('/api/loyalty/lookup', () => fail('internal', 'Down')));
    await userEvent.click(screen.getByRole('button', { name: t.reload }));
    const line = await screen.findByText(t.reloadFailed);
    await expect(getComputedStyle(line).color).toBe('rgb(212, 46, 46)');
    await showsResult([PHONES.vilenser, '2.150.000₫']);
    (document.activeElement as HTMLElement).blur();
  },
};
/** @summary Use for a "Tải lại" that failed at 1440: the old figures stay and a red line says so. No frame draws it. */
export const ReloadFailedDesktop: Story = { ...at('desktop'), ...reloadFailed };
/** @summary Use for a "Tải lại" that failed on a phone. */
export const ReloadFailedMobile: Story = { ...at('mobile'), ...reloadFailed };

const expiredReload: Story = {
  play: async ({ msw }) => {
    await toResult(PHONES.vip, 'Xin chào, Minh Anh', ['Nguyễn Minh Anh']);
    msw.use(http.post('/api/loyalty/lookup', () => fail('phone_unverified', 'Verify this phone to see its member tier')));
    await userEvent.click(screen.getByRole('button', { name: t.reload }));
    await screen.findByRole('dialog', { name: dict.auth.code.title });
    await waitFor(() => expect(screen.getByLabelText(dict.auth.otpCode)).toHaveFocus());
    await expect(screen.getByText(/0938 123 123/)).toBeVisible();
    await expect(screen.queryByText('Nguyễn Minh Anh')).not.toBeInTheDocument();
  },
};
/** @summary Use for a "Tải lại" after the 30 minutes of a code at 1440: the result is gone and a new code is asked for the same phone. */
export const ExpiredReloadDesktop: Story = { ...at('desktop'), ...expiredReload };
/** @summary Use for a "Tải lại" after the 30 minutes of a code, on a phone. */
export const ExpiredReloadMobile: Story = { ...at('mobile'), ...expiredReload };
