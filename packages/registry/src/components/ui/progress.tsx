import { Progress as BaseProgress } from '@base-ui/react/progress';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type ProgressTone = 'accent' | 'success' | 'warning' | 'danger';
export type ProgressSize = 'sm' | 'md' | 'lg';

export const ProgressRoot = BaseProgress.Root;

const TRACK_SIZES: Record<ProgressSize, string> = {
  sm: 'h-1',
  md: 'h-1.5',
  lg: 'h-2.5',
};

const INDICATOR_TONES: Record<ProgressTone, string> = {
  accent: 'bg-accent-solid',
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
  danger: 'bg-danger-solid',
};

export interface ProgressTrackProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseProgress.Track>, 'className'> {
  size?: ProgressSize;
  className?: string;
}

export function ProgressTrack({ size = 'md', className, ...props }: ProgressTrackProps) {
  return (
    <BaseProgress.Track
      className={cn(
        'ol-progress-track relative w-full overflow-hidden rounded-full bg-fill',
        TRACK_SIZES[size],
        className,
      )}
      {...props}
    />
  );
}

export interface ProgressIndicatorProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseProgress.Indicator>, 'className'> {
  tone?: ProgressTone;
  className?: string;
}

export function ProgressIndicator({
  tone = 'accent',
  className,
  ...props
}: ProgressIndicatorProps) {
  return (
    <BaseProgress.Indicator
      className={cn(
        'ol-progress-indicator block h-full rounded-full transition-[width] duration-[var(--ol-duration-normal)] ease-standard',
        'data-[indeterminate]:ol-progress-indeterminate data-[indeterminate]:w-2/5',
        INDICATOR_TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export function ProgressLabel({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseProgress.Label>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseProgress.Label
      className={cn('text-xs font-medium tracking-[-0.005em] text-fg', className)}
      {...props}
    />
  );
}

export function ProgressValue({
  className,
  ...props
}: Omit<ComponentPropsWithoutRef<typeof BaseProgress.Value>, 'className'> & {
  className?: string;
}) {
  return (
    <BaseProgress.Value
      className={cn('ol-tabular font-mono text-xs text-fg-muted', className)}
      {...props}
    />
  );
}

export interface ProgressProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseProgress.Root>, 'className'> {
  label?: ReactNode;
  showValue?: boolean;
  tone?: ProgressTone;
  size?: ProgressSize;
  className?: string;
}

export function Progress({
  value,
  label,
  showValue = false,
  tone = 'accent',
  size = 'md',
  className,
  ...props
}: ProgressProps) {
  return (
    <BaseProgress.Root
      value={value}
      className={cn('flex w-full flex-col gap-1.5', className)}
      {...props}
    >
      {(label || showValue) && (
        <div className="flex items-center justify-between gap-2">
          {label ? <ProgressLabel>{label}</ProgressLabel> : <span />}
          {showValue && value !== null && <ProgressValue />}
        </div>
      )}
      <ProgressTrack size={size}>
        <ProgressIndicator tone={tone} />
      </ProgressTrack>
    </BaseProgress.Root>
  );
}

export type SpinnerSize = 'xs' | 'sm' | 'md' | 'lg';

export interface SpinnerProps {
  size?: SpinnerSize;
  label?: string;
  decorative?: boolean;
  className?: string;
}

const SPINNER_SIZES: Record<SpinnerSize, string> = {
  xs: 'size-3',
  sm: 'size-3.5',
  md: 'size-4',
  lg: 'size-5',
};

export function Spinner({
  size = 'md',
  label = 'Loading',
  decorative = false,
  className,
}: SpinnerProps) {
  const glyph = (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      className={cn('ol-spin shrink-0 text-current', SPINNER_SIZES[size], decorative && className)}
    >
      <circle cx="8" cy="8" r="6" opacity={0.22} />
      <path d="M14 8a6 6 0 0 0-6-6" strokeLinecap="round" />
    </svg>
  );

  if (decorative) {
    return glyph;
  }

  return (
    <span role="status" className={cn('inline-flex items-center justify-center', className)}>
      {glyph}
      <span className="sr-only">{label}</span>
    </span>
  );
}
