import { TrendingDown, TrendingUp } from 'lucide-react';
import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type StatTone = 'neutral' | 'accent' | 'success' | 'warning' | 'danger' | 'info';

export interface SparklineProps {
  values: readonly number[];
  tone?: StatTone;
  label?: string;
  className?: string;
}

const SPARKLINE_STROKE: Record<StatTone, string> = {
  neutral: 'text-fg-muted',
  accent: 'text-accent-solid',
  success: 'text-success-solid',
  warning: 'text-warning-solid',
  danger: 'text-danger-solid',
  info: 'text-info-solid',
};

export function Sparkline({
  values,
  tone = 'accent',
  label = 'Trend sparkline',
  className,
}: SparklineProps) {
  const finite = values.filter((v) => Number.isFinite(v));
  const safe = finite.length > 0 ? finite : [0, 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const coords = safe.map((v, idx) => ({
    x: safe.length === 1 ? 50 : (idx / (safe.length - 1)) * 96 + 2,
    y: 25 - ((v - min) / span) * 20,
  }));
  const points = coords.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const first = coords[0];
  const last = coords[coords.length - 1];
  const areaPoints =
    first && last ? `${first.x.toFixed(1)},29 ${points} ${last.x.toFixed(1)},29` : '';

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox="0 0 100 30"
      preserveAspectRatio="none"
      className={cn('h-8 w-24 shrink-0 overflow-visible', SPARKLINE_STROKE[tone], className)}
    >
      {safe.length === 1 ? (
        <circle cx="50" cy="15" r="2.5" fill="currentColor" />
      ) : (
        <>
          <polygon points={areaPoints} fill="currentColor" opacity={0.12} />
          <polyline
            fill="none"
            stroke="currentColor"
            strokeWidth={1.75}
            strokeLinecap="round"
            strokeLinejoin="round"
            vectorEffect="non-scaling-stroke"
            points={points}
          />
          {last && <circle cx={last.x} cy={last.y} r="2.2" fill="currentColor" />}
        </>
      )}
    </svg>
  );
}

const VALUE_TONE: Record<StatTone, string> = {
  neutral: 'text-fg',
  accent: 'text-fg',
  success: 'text-fg',
  warning: 'text-fg',
  danger: 'text-danger-text-strong',
  info: 'text-fg',
};

const INDICATOR_DOT: Record<StatTone, string> = {
  neutral: 'bg-fg-subtle',
  accent: 'bg-accent-solid',
  success: 'bg-success-solid',
  warning: 'bg-warning-solid',
  danger: 'bg-danger-solid',
  info: 'bg-info-solid',
};

export interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
  label: ReactNode;
  value: ReactNode;
  unit?: ReactNode;
  hint?: ReactNode;
  tone?: StatTone;
  delta?: {
    label: string;
    good: boolean;
  };
  sparkline?: readonly number[];
  sparklineLabel?: string;
}

export function StatCard({
  label,
  value,
  unit,
  hint,
  tone = 'neutral',
  delta,
  sparkline,
  sparklineLabel,
  className,
  ...props
}: StatCardProps) {
  return (
    <div
      className={cn(
        'ol-surface-card flex flex-col justify-between gap-3 rounded-container border border-border p-5',
        className,
      )}
      {...props}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 text-xs font-medium text-fg-muted">
          <span className={cn('size-1.5 rounded-full', INDICATOR_DOT[tone])} aria-hidden="true" />
          <span>{label}</span>
        </span>
        {delta && (
          <span
            data-good={delta.good ? 'true' : 'false'}
            className={cn(
              'inline-flex items-center gap-1 rounded-badge border pl-1.5 pr-2 py-0.5 text-[11px] font-medium tabular-nums',
              delta.good
                ? 'ol-pill-success text-success-text-strong'
                : 'ol-pill-danger text-danger-text-strong',
            )}
          >
            {delta.good ? (
              <TrendingUp className="size-3" aria-hidden="true" />
            ) : (
              <TrendingDown className="size-3" aria-hidden="true" />
            )}
            <span>{delta.label}</span>
          </span>
        )}
      </div>

      <div className="flex items-end justify-between gap-3">
        <div className="flex items-baseline gap-1.5">
          <span
            className={cn(
              'text-[28px] leading-none font-semibold tracking-[-0.035em] tabular-nums',
              VALUE_TONE[tone],
            )}
          >
            {value}
          </span>
          {unit && <span className="font-mono text-xs text-fg-subtle">{unit}</span>}
        </div>
        {sparkline && sparkline.length > 0 && (
          <Sparkline values={sparkline} tone={tone} label={sparklineLabel} />
        )}
      </div>

      {hint && <div className="text-xs text-fg-subtle">{hint}</div>}
    </div>
  );
}

export interface StatGridProps extends HTMLAttributes<HTMLDivElement> {
  columns?: 2 | 3 | 4;
}

const GRID_COLS: Record<2 | 3 | 4, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4',
};

export function StatGrid({ columns = 4, className, ...props }: StatGridProps) {
  return <div className={cn('grid gap-3.5', GRID_COLS[columns], className)} {...props} />;
}
