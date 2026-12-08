import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type OpticalChamberTone =
  | 'darkroom'
  | 'well'
  | 'stage'
  | 'ceramic'
  | 'porcelain'
  | 'pearl'
  | 'auto';
export type OpticalChamberAspect = 'auto' | 'stage' | 'video' | 'square';
export type OpticalChamberHeight = 'auto' | 'sm' | 'md' | 'lg';

export interface OpticalChamberProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  tone?: OpticalChamberTone;
  aspect?: OpticalChamberAspect;
  height?: OpticalChamberHeight;
  /** Optional subtle coordinate grid (strictly off by default for clean darkroom stages). @default false */
  grid?: boolean;
  title?: ReactNode;
  badge?: ReactNode;
  actions?: ReactNode;
  footer?: ReactNode;
  stageClassName?: string;
}

const ASPECT_CLASSES: Record<OpticalChamberAspect, string> = {
  auto: 'min-h-40',
  stage: 'min-h-60',
  video: 'aspect-video',
  square: 'aspect-square',
};

/**
 * Pure-carbon / ceramic concentric double-bezel optical showcase frame (`.ol-chamber`).
 * - Borderless 5-layer top-lit hardware bezel (`border: 0`, `--ol-shadow-bezel-outer`)
 *   housing a recessed matte inner well (`--ol-surface-well`, `--ol-shadow-bezel-inner`).
 * - Strictly clean by default: `grid={false}`, zero corner watermarks, zero noisy borders.
 * - Supports locked vertical heights (`height="sm" | "md" | "lg"` -> `240px` / `340px` / `420px`)
 *   so interactive Playgrounds and Gallery stages never jump height when switching props or items.
 */
export function OpticalChamber({
  tone = 'darkroom',
  aspect = 'stage',
  height = 'auto',
  grid = false,
  title,
  badge,
  actions,
  footer,
  className,
  stageClassName,
  children,
  ...props
}: OpticalChamberProps) {
  const hasHeader = Boolean(title || badge || actions);
  const hasLockedHeight = height !== 'auto';

  return (
    <div
      data-ol-chamber-tone={tone}
      data-ol-chamber-height={height}
      data-ol-radius="2xl"
      data-ol-inset="2-5"
      className={cn(
        'ol-chamber ol-optical-chamber ol-concentric-parent relative flex flex-col gap-2 overflow-clip text-fg',
        className,
      )}
      {...props}
    >
      {hasHeader && (
        <div className="flex items-center justify-between gap-2 px-2 pt-0.5">
          <div className="flex min-w-0 items-center gap-2">
            {title && (
              <span className="truncate text-xs font-medium tracking-[-0.01em] text-fg-muted">
                {title}
              </span>
            )}
            {badge}
          </div>
          {actions && <div className="ms-auto flex shrink-0 items-center gap-1.5">{actions}</div>}
        </div>
      )}

      <div
        data-ol-chamber-tone={tone}
        data-ol-chamber-height={height}
        className={cn(
          'ol-chamber-well ol-concentric-child relative flex w-full items-center justify-center overflow-clip p-6',
          !hasLockedHeight && 'flex-1',
          grid && 'ol-optical-grid',
          !hasLockedHeight && ASPECT_CLASSES[aspect],
          stageClassName,
        )}
      >
        {children}
      </div>

      {footer && (
        <div className="flex items-center justify-between gap-2 px-2 pb-0.5 text-xs text-fg-muted">
          {footer}
        </div>
      )}
    </div>
  );
}
