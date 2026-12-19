import { openerRedirect, type OpenerPageProps } from '@/features/auth/opener';

/** The old /sign-up address: Home with the pop-up on that step (spec #343). */
export default async function SignUpOpener(props: OpenerPageProps): Promise<never> {
  return openerRedirect('sign-up', props);
}
