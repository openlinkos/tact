import { Children, Fragment, type HTMLAttributes, isValidElement, type ReactNode } from 'react';
import { cn } from '@/lib/utils';

export type KbdSize = 'xs' | 'sm' | 'md';
export type KbdVariant = 'default' | 'subtle';

export interface KbdProps extends HTMLAttributes<HTMLElement> {
  size?: KbdSize;
  variant?: KbdVariant;
}

const SIZE_CLASSES: Record<KbdSize, string> = {
  xs: 'min-w-4.5 h-4.5 px-1 text-[10px]',
  sm: 'min-w-5 h-5 px-1.5 text-[11px]',
  md: 'min-w-6 h-6 px-1.5 text-xs',
};

const VARIANT_CLASSES: Record<KbdVariant, string> = {
  default: 'ol-kbd bg-surface border-border-strong/80 text-fg-muted',
  subtle: 'bg-fill-subtle border-border text-fg-subtle',
};

export function Kbd({ size = 'sm', variant = 'default', className, ...props }: KbdProps) {
  return (
    <kbd
      className={cn(
        'ol-tabular inline-flex shrink-0 items-center justify-center rounded-xs border font-mono font-medium leading-none select-none',
        SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        className,
      )}
      {...props}
    />
  );
}

export interface KbdGroupProps extends HTMLAttributes<HTMLSpanElement> {
  separator?: ReactNode;
  children: ReactNode;
}

export function KbdGroup({ separator, className, children, ...props }: KbdGroupProps) {
  const entries = Children.toArray(children).map((item) => ({
    item,
    key: isValidElement(item) && item.key !== null ? String(item.key) : String(item),
  }));

  return (
    <span
      className={cn('inline-flex items-center gap-1 text-fg-subtle select-none', className)}
      {...props}
    >
      {separator
        ? entries.map((entry, idx) => (
            <Fragment key={entry.key}>
              {idx > 0 && (
                <span aria-hidden="true" className="text-[11px] text-fg-subtle">
                  {separator}
                </span>
              )}
              {entry.item}
            </Fragment>
          ))
        : children}
    </span>
  );
}
