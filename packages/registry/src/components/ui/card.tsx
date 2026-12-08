import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type CardTone = 'default' | 'danger' | 'accent';
export type CardVariant = 'bezel' | 'surface' | 'stage' | 'inspector';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: CardTone;
  variant?: CardVariant;
  interactive?: boolean;
}

const TONE_CLASSES: Record<CardTone, string> = {
  default: '',
  danger: 'ring-1 ring-inset ring-danger-border/50',
  accent: 'ring-1 ring-inset ring-accent-border/50',
};

const VARIANT_CLASSES: Record<CardVariant, string> = {
  bezel: 'ol-surface-card ol-bezel-card',
  surface: 'ol-surface-card rounded-overlay',
  stage: 'ol-surface-card ol-stage-matte',
  inspector: 'ol-surface-card ol-inspector-panel',
};

/**
 * Opaque L2 pure-carbon / porcelain hardware bezel content container (zero backdrop-filter blur,
 * border: 0 with 5-layer top-lit hardware bezel separation).
 */
export function Card({
  tone = 'default',
  variant = 'bezel',
  interactive = false,
  className,
  children,
  ...props
}: CardProps) {
  return (
    <div
      data-ol-layer="content"
      data-interactive={interactive ? 'true' : undefined}
      className={cn(
        'overflow-hidden text-fg',
        VARIANT_CLASSES[variant],
        TONE_CLASSES[tone],
        interactive && 'ol-bezel-card-interactive cursor-pointer',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('flex flex-col gap-1 px-5 pt-5 pb-3', className)} {...props} />;
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h3
      className={cn('text-[15px] leading-snug font-medium tracking-tight text-fg', className)}
      {...props}
    />
  );
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn('text-sm leading-relaxed text-fg-muted', className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('min-w-0 px-5 pb-5', className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'ol-card-footer flex items-center justify-between gap-3 px-5 py-3.5',
        className,
      )}
      {...props}
    />
  );
}
