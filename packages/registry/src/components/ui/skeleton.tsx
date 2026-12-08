import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type SkeletonVariant = 'rect' | 'text' | 'circle';

export interface SkeletonProps extends HTMLAttributes<HTMLDivElement> {
  variant?: SkeletonVariant;
}

const VARIANT_CLASSES: Record<SkeletonVariant, string> = {
  rect: 'rounded-control',
  text: 'h-3.5 w-full rounded-xs',
  circle: 'size-9 rounded-full',
};

export function Skeleton({ variant = 'rect', className, ...props }: SkeletonProps) {
  return (
    <div
      aria-hidden="true"
      data-variant={variant}
      className={cn('ol-skeleton bg-fill', VARIANT_CLASSES[variant], className)}
      {...props}
    />
  );
}

export interface SkeletonTextProps extends HTMLAttributes<HTMLDivElement> {
  lines?: number;
}

export function SkeletonText({ lines = 3, className, ...props }: SkeletonTextProps) {
  const count = Math.max(1, Math.min(lines, 12));
  const lineIds = Array.from({ length: count }, (_, idx) => idx + 1);

  return (
    <div aria-hidden="true" className={cn('flex flex-col gap-2', className)} {...props}>
      {lineIds.map((lineNumber) => (
        <Skeleton
          key={`skeleton-line-${lineNumber}`}
          variant="text"
          className={lineNumber === count && count > 1 ? 'w-3/4' : 'w-full'}
        />
      ))}
    </div>
  );
}

export interface SkeletonRowsProps extends HTMLAttributes<HTMLDivElement> {
  rows?: number;
  columns?: number;
}

export function SkeletonRows({ rows = 4, columns = 4, className, ...props }: SkeletonRowsProps) {
  const rowIds = Array.from({ length: Math.max(1, Math.min(rows, 20)) }, (_, idx) => idx + 1);
  const colIds = Array.from({ length: Math.max(1, Math.min(columns, 8)) }, (_, idx) => idx + 1);

  return (
    <div
      aria-hidden="true"
      className={cn('flex flex-col divide-y divide-border', className)}
      {...props}
    >
      {rowIds.map((rowNum) => (
        <div key={`skeleton-row-${rowNum}`} className="flex items-center gap-4 py-3">
          {colIds.map((colNum) => (
            <Skeleton
              key={`skeleton-cell-${rowNum}-${colNum}`}
              variant="text"
              className={cn(
                'h-3.5',
                colNum === 1 ? 'w-1/3' : colNum === colIds.length ? 'w-16 ms-auto' : 'flex-1',
              )}
            />
          ))}
        </div>
      ))}
    </div>
  );
}

export interface SkeletonRegionProps extends HTMLAttributes<HTMLDivElement> {
  label?: string;
  children: ReactNode;
}

export function SkeletonRegion({
  label = 'Loading content',
  className,
  children,
  ...props
}: SkeletonRegionProps) {
  return (
    <div role="status" aria-busy="true" aria-live="polite" className={className} {...props}>
      <span className="sr-only">{label}</span>
      {children}
    </div>
  );
}
