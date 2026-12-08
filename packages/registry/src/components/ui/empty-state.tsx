import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type EmptyStateVariant = 'first-use' | 'no-results' | 'cleared' | 'error';
export type EmptyStateSize = 'sm' | 'md' | 'lg';

export interface EmptyStateProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  variant?: EmptyStateVariant;
  size?: EmptyStateSize;
  icon?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  secondaryAction?: ReactNode;
  bordered?: boolean;
}

const SIZE_PADDING: Record<EmptyStateSize, string> = {
  sm: 'px-4 py-8 gap-2.5',
  md: 'px-6 py-12 gap-3',
  lg: 'px-8 py-16 gap-3.5',
};

const ICON_RING: Record<EmptyStateVariant, string> = {
  'first-use': 'bg-fill-subtle border-border text-fg-muted',
  'no-results': 'bg-fill-subtle border-border text-fg-muted',
  cleared: 'bg-success-bg border-success-border text-success-text',
  error: 'bg-danger-bg border-danger-border text-danger-text',
};

export function EmptyState({
  variant = 'first-use',
  size = 'md',
  icon,
  title,
  description,
  action,
  secondaryAction,
  bordered = false,
  className,
  children,
  ...props
}: EmptyStateProps) {
  return (
    <div
      data-variant={variant}
      className={cn(
        'flex w-full flex-col items-center justify-center text-center',
        SIZE_PADDING[size],
        bordered && 'rounded-container border border-dashed border-border-strong bg-bg-subtle/60',
        className,
      )}
      {...props}
    >
      {icon && (
        <div
          aria-hidden="true"
          className={cn(
            'mb-1 inline-flex size-10 shrink-0 items-center justify-center rounded-container border',
            ICON_RING[variant],
          )}
        >
          {icon}
        </div>
      )}
      <div className="flex max-w-md flex-col items-center gap-1">
        <h3 className="text-sm font-semibold tracking-[-0.01em] text-fg text-balance">{title}</h3>
        {description && (
          <p className="text-xs leading-relaxed text-fg-muted text-pretty">{description}</p>
        )}
      </div>
      {children}
      {(action || secondaryAction) && (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2">
          {action}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
