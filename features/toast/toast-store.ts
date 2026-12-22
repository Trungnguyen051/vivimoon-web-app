'use client';
import { Toast } from '@base-ui/react/toast';
import { toastRole, type ToastTone } from '@/components/ui/toast';

/** How long a toast stays before it leaves on its own (spec #343, "Toast host"). */
export const TOAST_VISIBLE_MS = 3000;

/**
 * The whole site's toast queue, Base UI's: module-level, so a toast raised just before a move to another page is still there after it.
 * `ToastHost` subscribes and renders it; a toast raised with no host mounted is dropped.
 */
export const toastManager = Toast.createToastManager();

/** The one call any client code uses to show a toast. A tone that speaks as an alert is announced urgently. */
export const showToast = (tone: ToastTone, message: string) => {
  toastManager.add({ type: tone, title: message, priority: toastRole[tone] === 'alert' ? 'high' : 'low' });
};
