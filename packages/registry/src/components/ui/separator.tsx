import { Separator as BaseSeparator } from '@base-ui/react/separator';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import { cn } from '@/lib/utils';

export interface SeparatorProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseSeparator>, 'className'> {
  decorative?: boolean;
  label?: ReactNode;
  className?: string;
}

export function Separator({
  orientation = 'horizontal',
  decorative = false,
  label,
  className,
  ...props
}: SeparatorProps) {
  if (label && orientation === 'horizontal') {
    const inner = (
      <>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
        <span className="shrink-0 text-xs font-medium text-fg-subtle">{label}</span>
        <span aria-hidden="true" className="h-px flex-1 bg-border" />
      </>
    );

    if (decorative) {
      return (
        <div role="none" className={cn('flex w-full items-center gap-3', className)}>
          {inner}
        </div>
      );
    }

    return (
      <BaseSeparator
        orientation="horizontal"
        className={cn('flex w-full items-center gap-3', className)}
        {...props}
      >
        {inner}
      </BaseSeparator>
    );
  }

  return (
    <BaseSeparator
      orientation={orientation}
      aria-hidden={decorative || undefined}
      role={decorative ? 'none' : undefined}
      className={cn(
        'shrink-0 bg-border',
        orientation === 'horizontal' ? 'h-px w-full' : 'w-px self-stretch min-h-4',
        className,
      )}
      {...props}
    />
  );
}
