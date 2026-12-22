'use client';

import { Progress as ProgressPrimitive } from '@base-ui/react/progress';
import { cn } from '@/lib/utils/cn';

/**
 * How far something is towards a goal (shadcn's progress, on Base UI): announced as a progress bar with a value from 0 to
 * 100. Name it with `aria-label` or `aria-labelledby`, and compose it with `ProgressTrack` and `ProgressIndicator`, which
 * fills to the value. The default look is the cart's Freeship bar; restyle the two parts for another. Not for a wait of
 * unknown length.
 *
 * @summary A thin bar that shows, and announces, how far something is towards a goal.
 */
function Progress(props: ProgressPrimitive.Root.Props) {
  return <ProgressPrimitive.Root data-slot="progress" {...props} />;
}

function ProgressTrack({ className, ...props }: ProgressPrimitive.Track.Props) {
  return <ProgressPrimitive.Track data-slot="progress-track" className={cn('h-1 w-full overflow-hidden rounded-full bg-neutral-5', className)} {...props} />;
}

function ProgressIndicator({ className, ...props }: ProgressPrimitive.Indicator.Props) {
  return <ProgressPrimitive.Indicator data-slot="progress-indicator" className={cn('h-full rounded-full bg-neutral-1', className)} {...props} />;
}

export { Progress, ProgressTrack, ProgressIndicator };
