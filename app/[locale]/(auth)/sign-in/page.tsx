import { openerRedirect, type OpenerPageProps } from '@/features/auth/opener';

/** The old /sign-in address: Home with the pop-up on that step (spec #343). */
export default async function SignInOpener(props: OpenerPageProps): Promise<never> {
  return openerRedirect('sign-in', props);
}
