import { Avatar as BaseAvatar } from '@base-ui/react/avatar';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type AvatarShape = 'circle' | 'rounded';
export type AvatarStatus = 'online' | 'busy' | 'away' | 'offline';

export const AvatarRoot = BaseAvatar.Root;

const SIZE_CLASSES: Record<AvatarSize, string> = {
  xs: 'size-6 text-[10px]',
  sm: 'size-7 text-[11px]',
  md: 'size-8 text-xs',
  lg: 'size-10 text-sm',
  xl: 'size-12 text-base',
};

const STATUS_DOT_SIZES: Record<AvatarSize, string> = {
  xs: 'size-1.5',
  sm: 'size-2',
  md: 'size-2',
  lg: 'size-2.5',
  xl: 'size-3',
};

const STATUS_DOT_COLORS: Record<AvatarStatus, string> = {
  online: 'bg-success-solid',
  busy: 'bg-danger-solid',
  away: 'bg-warning-solid',
  offline: 'bg-fg-subtle',
};

export function getInitials(name?: string): string {
  if (!name) return '?';
  const trimmed = name.trim();
  if (!trimmed) return '?';
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    const first = parts[0]?.[0] ?? '';
    const last = parts[parts.length - 1]?.[0] ?? '';
    return `${first}${last}`.toUpperCase();
  }
  return Array.from(trimmed).slice(0, 2).join('').toUpperCase();
}

export interface AvatarImageProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAvatar.Image>, 'className'> {
  className?: string;
}

export function AvatarImage({ className, alt = '', ...props }: AvatarImageProps) {
  return (
    <BaseAvatar.Image alt={alt} className={cn('size-full object-cover', className)} {...props} />
  );
}

export interface AvatarFallbackProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAvatar.Fallback>, 'className'> {
  className?: string;
}

export function AvatarFallback({ className, ...props }: AvatarFallbackProps) {
  return (
    <BaseAvatar.Fallback
      className={cn(
        'flex size-full items-center justify-center bg-fill font-medium tracking-[-0.01em] text-fg-muted select-none',
        className,
      )}
      {...props}
    />
  );
}

export interface AvatarProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseAvatar.Root>, 'className'> {
  src?: string;
  alt?: string;
  name?: string;
  fallback?: ReactNode;
  size?: AvatarSize;
  shape?: AvatarShape;
  status?: AvatarStatus;
  statusLabel?: string;
  className?: string;
}

export function Avatar({
  src,
  alt,
  name,
  fallback,
  size = 'md',
  shape = 'circle',
  status,
  statusLabel,
  className,
  children,
  ...props
}: AvatarProps) {
  const shapeClass = shape === 'circle' ? 'rounded-full' : 'rounded-control';

  return (
    <span className={cn('relative inline-flex shrink-0', className)}>
      <BaseAvatar.Root
        className={cn(
          'relative inline-flex shrink-0 items-center justify-center overflow-hidden border border-border bg-fill-subtle',
          SIZE_CLASSES[size],
          shapeClass,
        )}
        {...props}
      >
        {children ?? (
          <>
            {src && <AvatarImage src={src} alt={alt ?? name ?? ''} />}
            <AvatarFallback>{fallback ?? getInitials(name ?? alt)}</AvatarFallback>
          </>
        )}
      </BaseAvatar.Root>
      {status && (
        <span
          aria-hidden={!statusLabel}
          className={cn(
            'absolute end-0 bottom-0 inline-block rounded-full ring-2 ring-surface',
            STATUS_DOT_SIZES[size],
            STATUS_DOT_COLORS[status],
          )}
        >
          {statusLabel && <span className="sr-only">{statusLabel}</span>}
        </span>
      )}
    </span>
  );
}
