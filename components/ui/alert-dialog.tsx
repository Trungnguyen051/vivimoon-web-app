'use client';

import { AlertDialog as AlertDialogPrimitive } from '@base-ui/react/alert-dialog';

/**
 * A question the shopper has to answer (shadcn's alert dialog, on Base UI): announced as an alert dialog, closed by its
 * buttons, the X and Escape, never by a press outside. Base UI builds it from the Dialog's own parts, so it draws with
 * the `AlertDialog*` names of `DialogContent` and its parts. For a form, or anything a stray press may dismiss, use `Dialog`.
 *
 * @summary Confirm pop-up that a press outside cannot close.
 */
function AlertDialog(props: AlertDialogPrimitive.Root.Props) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />;
}

export { AlertDialog };
export {
  DialogContent as AlertDialogContent,
  DialogDescription as AlertDialogDescription,
  DialogHeader as AlertDialogHeader,
  DialogTitle as AlertDialogTitle,
} from './dialog';
