import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type BadgeTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';
export type BadgeVariant = 'soft' | 'solid' | 'outline';

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  variant?: BadgeVariant;
  mono?: boolean;
  square?: boolean;
  dot?: boolean;
  live?: boolean;
}

const TONE_VARIANT: Record<BadgeVariant, Record<BadgeTone, string>> = {
  soft: {
    neutral: 'ol-pill-neutral text-fg-muted',
    accent: 'ol-pill-tinted',
    success: 'ol-pill-success text-success-text-strong',
    warning: 'ol-pill-warning text-warning-text-strong',
    danger: 'ol-pill-danger text-danger-text-strong',
    info: 'ol-pill-info text-info-text-strong',
  },
  solid: {
    neutral: 'ol-pill-btn bg-fg text-bg',
    accent: 'ol-btn-primary',
    success: 'bg-success-solid text-success-on-solid',
    warning: 'bg-warning-solid text-warning-on-solid',
    danger: 'bg-danger-solid text-danger-on-solid',
    info: 'bg-info-solid text-info-on-solid',
  },
  outline: {
    neutral: 'bg-transparent text-fg-muted ring-1 ring-inset ring-border-strong/60',
    accent: 'bg-transparent text-accent-text ring-1 ring-inset ring-accent-border/60',
    success: 'bg-transparent text-success-text ring-1 ring-inset ring-success-border/60',
    warning: 'bg-transparent text-warning-text ring-1 ring-inset ring-warning-border/60',
    danger: 'bg-transparent text-danger-text ring-1 ring-inset ring-danger-border/60',
    info: 'bg-transparent text-info-text ring-1 ring-inset ring-info-border/60',
  },
};

const DOT_COLORS: Record<BadgeTone, string> = {
  neutral: 'bg-fg-subtle',
  accent: 'bg-accent-solid',
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
  danger: 'bg-danger-solid',
  info: 'bg-info-solid',
};

export function Badge({
  tone = 'neutral',
  variant = 'soft',
  mono = false,
  square = false,
  dot = false,
  live = false,
  className,
  children,
  ...props
}: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[11px] font-medium leading-4 tracking-[-0.005em] whitespace-nowrap transition-colors duration-[var(--ol-duration-fast)] ease-spring',
        (dot || live) && 'pl-2',
        square ? 'rounded-sm' : 'rounded-full',
        mono && 'font-mono tabular-nums tracking-normal',
        TONE_VARIANT[variant][tone],
        className,
      )}
      {...props}
    >
      {(dot || live) && (
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex size-1.5 shrink-0 rounded-full',
            live && 'ol-live-dot',
            variant === 'solid' ? 'bg-current' : DOT_COLORS[tone],
          )}
        />
      )}
      {children}
    </span>
  );
}
