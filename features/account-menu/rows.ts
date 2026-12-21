import { Key01, LogOut01, MarkerPin01, Receipt, Ticket01, User01 } from '@untitledui/icons';
import type { Locale } from '@/lib/i18n/config';
import type { Dictionary } from '@/lib/i18n/dictionaries';

type AccountMenuRowId = keyof Dictionary['accountMenu']['rows'];

/** Where a row leads: an account page under `/{locale}/account/`, or signing out. */
type AccountMenuTarget = 'profile' | 'orders' | 'vouchers' | 'addresses' | 'sign-out';

/**
 * The one list of Account Menu rows (GLOSSARY "Account Menu", spec #343): the menu and the
 * account pages' sidebar both render it. `pages` lead to an account page; `actions` sit under the
 * divider. Names come from `dict.accountMenu.rows`.
 */
export const ACCOUNT_MENU_ROWS = [
  { id: 'account-info', icon: User01, target: 'profile', group: 'pages' },
  { id: 'orders', icon: Receipt, target: 'orders', group: 'pages' },
  { id: 'vouchers', icon: Ticket01, target: 'vouchers', group: 'pages' },
  { id: 'addresses', icon: MarkerPin01, target: 'addresses', group: 'pages' },
  // The password is changed on the account info page until the Account pages spec builds its pop-up.
  { id: 'change-password', icon: Key01, target: 'profile', group: 'actions' },
  { id: 'sign-out', icon: LogOut01, target: 'sign-out', group: 'actions' },
] as const satisfies readonly {
  id: AccountMenuRowId;
  icon: React.ComponentType<{ className?: string }>;
  target: AccountMenuTarget;
  group: 'pages' | 'actions';
}[];

export type AccountMenuRow = (typeof ACCOUNT_MENU_ROWS)[number];

/** The address a page row opens. */
export const rowHref = (locale: Locale, target: Exclude<AccountMenuTarget, 'sign-out'>) => `/${locale}/account/${target}`;

/** The value of `?edit=` that opens account info in edit with the birthday focused: the menu's "Thêm ngay" sets it, the page reads it. */
export const EDIT_BIRTHDAY = 'birthday';

/** The address the birthday banner's "Thêm ngay" opens. */
export const birthdayHref = (locale: Locale) => `${rowHref(locale, 'profile')}?edit=${EDIT_BIRTHDAY}`;
