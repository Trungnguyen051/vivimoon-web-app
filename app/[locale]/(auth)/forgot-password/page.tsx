import { openerRedirect, type OpenerPageProps } from '@/features/auth/opener';

/** The old /forgot-password address: Home with the pop-up on that step (spec #343). */
export default async function ForgotPasswordOpener(props: OpenerPageProps): Promise<never> {
  return openerRedirect('forgot-password', props);
}
