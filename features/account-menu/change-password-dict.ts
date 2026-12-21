import type { Dictionary } from '@/lib/i18n/dictionaries';

/** What the change-password pop-up says: its own words plus the ones the forgot-password steps and sign-in already use, so each is written once. */
export type ChangePasswordDict = Dictionary['accountMenu']['changePassword'] &
  Pick<Dictionary['auth'], 'forgotPassword' | 'showPassword' | 'hidePassword'> & {
    helper: Dictionary['auth']['signUp']['passwordRule'];
    samePassword: string;
    /** The lock's line, "… thử lại sau {time}". */
    locked: string;
  };

/** Gathers `ChangePasswordDict` from the whole dictionary; a plain function, so a server layout can call it. */
export const changePasswordDict = (dict: Dictionary): ChangePasswordDict => ({
  ...dict.accountMenu.changePassword,
  forgotPassword: dict.auth.forgotPassword,
  showPassword: dict.auth.showPassword,
  hidePassword: dict.auth.hidePassword,
  helper: dict.auth.signUp.passwordRule,
  samePassword: dict.auth.reset.samePassword,
  locked: dict.auth.signInErrors.locked,
});
