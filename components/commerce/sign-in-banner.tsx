import { FaceWink } from '@untitledui/icons';
import type { Dictionary } from '@/lib/i18n/dictionaries';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

/**
 * @summary The guest's "Đừng bỏ lỡ ưu đãi" banner with its "Đăng nhập" button; show it only while signed out.
 *
 * Frames 1097:65897 (desktop, button at the right), 1131:8468 (mobile, button under the text).
 * Pass `onSignIn` the opener of the sign-in pop-up (`openAuth('sign-in')`), so the shopper stays on the page.
 */
export function SignInBanner({ dict, onSignIn, className }: { dict: Dictionary['signInBanner']; onSignIn: () => void; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-3 rounded-[16px] border border-primary-3 bg-primary-1 p-4 lg:flex-row lg:items-center lg:gap-2', className)}>
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <p className="flex items-center gap-2 text-body-14 text-neutral-1 lg:text-body-16">
          <FaceWink aria-hidden className="size-6 shrink-0" />
          {dict.title}
        </p>
        <p className="text-body-12 text-neutral-2 lg:text-body-14">{dict.body}</p>
      </div>
      <Button type="button" tone="black" size="sm" className="h-10 self-start px-4 text-body-16 lg:self-auto" onClick={onSignIn}>
        {dict.action}
      </Button>
    </div>
  );
}
