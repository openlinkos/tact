import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Minus,
  Pause,
  Wrench,
} from 'lucide-react';
import type { ComponentType, HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type StatusKind =
  | 'up'
  | 'down'
  | 'pending'
  | 'degraded'
  | 'maintenance'
  | 'paused'
  | 'unknown';

export type StatusTone = 'success' | 'danger' | 'warning' | 'info' | 'neutral';

interface StatusMeta {
  tone: StatusTone;
  label: string;
  Icon: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>;
}

const STATUS_META: Record<StatusKind, StatusMeta> = {
  up: { tone: 'success', label: 'Operational', Icon: CheckCircle2 },
  down: { tone: 'danger', label: 'Down', Icon: AlertCircle },
  pending: { tone: 'warning', label: 'Pending', Icon: Clock },
  degraded: { tone: 'warning', label: 'Degraded', Icon: AlertTriangle },
  maintenance: { tone: 'info', label: 'Maintenance', Icon: Wrench },
  paused: { tone: 'neutral', label: 'Paused', Icon: Pause },
  unknown: { tone: 'neutral', label: 'Unknown', Icon: Minus },
};

const TONE_CLASSES: Record<StatusTone, string> = {
  success: 'ol-pill-success text-success-text-strong',
  danger: 'ol-pill-danger text-danger-text-strong',
  warning: 'ol-pill-warning text-warning-text-strong',
  info: 'ol-pill-info text-info-text-strong',
  neutral: 'ol-pill-neutral text-fg-muted',
};

const DOT_CLASSES: Record<StatusTone, string> = {
  success: 'bg-success-solid',
  danger: 'bg-danger-solid',
  warning: 'bg-warning-solid',
  info: 'bg-info-solid',
  neutral: 'bg-fg-subtle',
};

export interface StatusPillProps extends HTMLAttributes<HTMLSpanElement> {
  status: StatusKind;
  label?: string;
}

export function StatusPill({ status, label, className, children, ...props }: StatusPillProps) {
  const meta = STATUS_META[status] ?? STATUS_META.unknown;
  const Icon = meta.Icon;
  const text = children ?? label ?? meta.label;

  return (
    <span
      data-status={status}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-badge border pl-1.5 pr-2 py-0.5 text-[11px] font-medium leading-4 tracking-[-0.005em] whitespace-nowrap transition-colors duration-[var(--ol-duration-fast)] ease-standard',
        TONE_CLASSES[meta.tone],
        className,
      )}
      {...props}
    >
      <span
        aria-hidden={true}
        className={cn('size-1.5 shrink-0 rounded-full', DOT_CLASSES[meta.tone])}
      />
      <Icon className="sr-only" aria-hidden={true} />
      <span>{text}</span>
    </span>
  );
}
