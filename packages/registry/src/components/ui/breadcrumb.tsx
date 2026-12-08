import { ChevronRight, MoreHorizontal } from 'lucide-react';
import type {
  AnchorHTMLAttributes,
  HTMLAttributes,
  LiHTMLAttributes,
  OlHTMLAttributes,
  ReactNode,
} from 'react';
import { cn } from '@/lib/utils';

export interface BreadcrumbProps extends HTMLAttributes<HTMLElement> {
  'aria-label'?: string;
}

export function Breadcrumb({
  'aria-label': ariaLabel = 'Breadcrumb',
  className,
  ...props
}: BreadcrumbProps) {
  return <nav aria-label={ariaLabel} className={cn('min-w-0', className)} {...props} />;
}

export function BreadcrumbList({ className, ...props }: OlHTMLAttributes<HTMLOListElement>) {
  return (
    <ol
      className={cn(
        'm-0 flex flex-wrap items-center gap-1.5 p-0 text-xs text-fg-muted list-none',
        className,
      )}
      {...props}
    />
  );
}

export function BreadcrumbItem({ className, ...props }: LiHTMLAttributes<HTMLLIElement>) {
  return <li className={cn('inline-flex min-w-0 items-center gap-1.5', className)} {...props} />;
}

export interface BreadcrumbLinkProps extends AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
}

export function BreadcrumbLink({ className, ...props }: BreadcrumbLinkProps) {
  return (
    <a
      className={cn(
        'ol-hit-expand truncate rounded-xs text-fg-muted transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:text-fg',
        className,
      )}
      {...props}
    />
  );
}

export function BreadcrumbPage({ className, ...props }: HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      aria-current="page"
      className={cn('truncate font-medium text-fg', className)}
      {...props}
    />
  );
}

export interface BreadcrumbSeparatorProps extends HTMLAttributes<HTMLLIElement> {
  children?: ReactNode;
}

export function BreadcrumbSeparator({ children, className, ...props }: BreadcrumbSeparatorProps) {
  return (
    <li
      role="presentation"
      aria-hidden="true"
      className={cn('inline-flex shrink-0 items-center text-fg-subtle', className)}
      {...props}
    >
      {children ?? <ChevronRight className="size-3.5 rtl:-scale-x-100" aria-hidden="true" />}
    </li>
  );
}

export interface BreadcrumbEllipsisProps extends HTMLAttributes<HTMLSpanElement> {
  label?: string;
}

export function BreadcrumbEllipsis({
  label = 'More pages',
  className,
  ...props
}: BreadcrumbEllipsisProps) {
  return (
    <span
      role="presentation"
      className={cn(
        'inline-flex size-5 items-center justify-center rounded-xs text-fg-subtle',
        className,
      )}
      {...props}
    >
      <MoreHorizontal className="size-3.5" aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}
