import { Heart, Key01, LogOut01, MarkerPin01, Receipt, Ticket01, User01 } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

type AccountMenuRowId = keyof Dictionary['accountMenu']['rows'];

/** Where a row leads: an account page under `/{locale}/account/`, or the action it runs (a pop-up, over the page the member is on). */
type AccountMenuTarget = 'profile' | 'orders' | 'vouchers' | 'addresses' | 'favorites' | 'change-password' | 'sign-out';

/**
 * The one list of Account Menu rows (GLOSSARY "Account Menu", spec #343): the menu and the
 * account pages' sidebar both render it. `pages` lead to an account page; `actions` sit under the
 * divider and open a pop-up (change password, sign out). Names come from `dict.accountMenu.rows`.
 */
export const ACCOUNT_MENU_ROWS = [
  { id: 'account-info', icon: User01, target: 'profile', group: 'pages' },
  { id: 'orders', icon: Receipt, target: 'orders', group: 'pages' },
  { id: 'vouchers', icon: Ticket01, target: 'vouchers', group: 'pages' },
  { id: 'addresses', icon: MarkerPin01, target: 'addresses', group: 'pages' },
  { id: 'favorites', icon: Heart, target: 'favorites', group: 'pages' },
  { id: 'change-password', icon: Key01, target: 'change-password', group: 'actions' },
  { id: 'sign-out', icon: LogOut01, target: 'sign-out', group: 'actions' },
] as const satisfies readonly {
  id: AccountMenuRowId;
  icon: React.ComponentType<{ className?: string }>;
  target: AccountMenuTarget;
  group: 'pages' | 'actions';
}[];

export type AccountMenuRow = (typeof ACCOUNT_MENU_ROWS)[number];

/** The address a page row opens. */
export const rowHref = (locale: Locale, target: Exclude<AccountMenuTarget, 'change-password' | 'sign-out'>) => `/${locale}/account/${target}`;

/** The value of `?edit=` that opens account info in edit with the birthday focused: the menu's "Thêm ngay" sets it, the page reads it. */
export const EDIT_BIRTHDAY = 'birthday';

/** The address the birthday banner's "Thêm ngay" opens. */
export const birthdayHref = (locale: Locale) => `${rowHref(locale, 'profile')}?edit=${EDIT_BIRTHDAY}`;
