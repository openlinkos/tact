import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type AlertTone = 'info' | 'success' | 'warning' | 'danger';
export type AlertVariant = 'soft' | 'outline' | 'banner';

export interface AlertProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: AlertTone;
  variant?: AlertVariant;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode | false;
  action?: ReactNode;
  onDismiss?: () => void;
  dismissLabel?: string;
}

const TONE_SURFACE: Record<AlertVariant, Record<AlertTone, string>> = {
  soft: {
    info: 'ol-alert ol-pill-info text-fg',
    success: 'ol-alert ol-pill-success text-fg',
    warning: 'ol-alert ol-pill-warning text-fg',
    danger: 'ol-alert ol-pill-danger text-fg',
  },
  outline: {
    info: 'ol-alert bg-surface border-info-border text-fg',
    success: 'ol-alert bg-surface border-success-border text-fg',
    warning: 'ol-alert bg-surface border-warning-border text-fg',
    danger: 'ol-alert bg-surface border-danger-border text-fg',
  },
  banner: {
    info: 'ol-alert ol-pill-info border-s-2 border-s-info-solid rounded-none text-fg',
    success: 'ol-alert ol-pill-success border-s-2 border-s-success-solid rounded-none text-fg',
    warning: 'ol-alert ol-pill-warning border-s-2 border-s-warning-solid rounded-none text-fg',
    danger: 'ol-alert ol-pill-danger border-s-2 border-s-danger-solid rounded-none text-fg',
  },
};

const ICON_TONE: Record<AlertTone, string> = {
  info: 'text-info-text',
  success: 'text-success-text',
  warning: 'text-warning-text',
  danger: 'text-danger-text',
};

const TITLE_TONE: Record<AlertTone, string> = {
  info: 'text-info-text-strong',
  success: 'text-success-text-strong',
  warning: 'text-warning-text-strong',
  danger: 'text-danger-text-strong',
};

function DefaultAlertIcon({ tone }: { tone: AlertTone }) {
  const iconClass = cn('size-4 shrink-0', ICON_TONE[tone]);
  switch (tone) {
    case 'success':
      return <CheckCircle2 aria-hidden="true" className={iconClass} />;
    case 'warning':
      return <AlertTriangle aria-hidden="true" className={iconClass} />;
    case 'danger':
      return <AlertCircle aria-hidden="true" className={iconClass} />;
    default:
      return <Info aria-hidden="true" className={iconClass} />;
  }
}

export function Alert({
  tone = 'info',
  variant = 'soft',
  title,
  description,
  icon,
  action,
  onDismiss,
  dismissLabel = 'Dismiss alert',
  role,
  className,
  children,
  ...props
}: AlertProps) {
  const resolvedRole = role ?? (tone === 'danger' ? 'alert' : 'status');
  const resolvedLive = resolvedRole === 'alert' ? 'assertive' : 'polite';

  return (
    <div
      role={resolvedRole}
      aria-live={props['aria-live'] ?? resolvedLive}
      data-tone={tone}
      data-variant={variant}
      className={cn(
        'relative flex items-start gap-3 border px-3.5 py-3 text-start text-sm',
        variant !== 'banner' && 'rounded-container',
        TONE_SURFACE[variant][tone],
        className,
      )}
      {...props}
    >
      {icon !== false && (
        <span className="mt-0.5 inline-flex shrink-0 items-center">
          {icon ?? <DefaultAlertIcon tone={tone} />}
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        {title && (
          <div className={cn('text-sm font-medium leading-5 tracking-[-0.01em]', TITLE_TONE[tone])}>
            {title}
          </div>
        )}
        {description && <div className="text-xs leading-relaxed text-fg-muted">{description}</div>}
        {children && <div className="text-xs leading-relaxed text-fg-muted">{children}</div>}
        {action && <div className="mt-1.5 flex flex-wrap items-center gap-2">{action}</div>}
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label={dismissLabel}
          className="ol-hit-expand ms-auto inline-flex size-6 shrink-0 items-center justify-center rounded-sm text-fg-subtle transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-hover hover:text-fg cursor-pointer"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      )}
    </div>
  );
}

export const Callout = Alert;
export type CalloutProps = AlertProps;
