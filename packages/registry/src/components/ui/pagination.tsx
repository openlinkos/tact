import { ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

export type PageToken = number | 'ellipsis-start' | 'ellipsis-end';

export function buildPageWindow(
  currentPage: number,
  totalPages: number,
  siblingCount = 1,
): PageToken[] {
  const safeTotal = Math.max(1, totalPages);
  const safeCurrent = Math.min(Math.max(1, currentPage), safeTotal);
  const maxVisible = siblingCount * 2 + 5;

  if (safeTotal <= maxVisible) {
    return Array.from({ length: safeTotal }, (_, idx) => idx + 1);
  }

  const leftSibling = Math.max(safeCurrent - siblingCount, 1);
  const rightSibling = Math.min(safeCurrent + siblingCount, safeTotal);

  const showLeftEllipsis = leftSibling > 2;
  const showRightEllipsis = rightSibling < safeTotal - 1;

  if (!showLeftEllipsis && showRightEllipsis) {
    const leftCount = 3 + siblingCount * 2;
    const leftRange = Array.from({ length: leftCount }, (_, idx) => idx + 1);
    return [...leftRange, 'ellipsis-end', safeTotal];
  }

  if (showLeftEllipsis && !showRightEllipsis) {
    const rightCount = 3 + siblingCount * 2;
    const rightStart = safeTotal - rightCount + 1;
    const rightRange = Array.from({ length: rightCount }, (_, idx) => rightStart + idx);
    return [1, 'ellipsis-start', ...rightRange];
  }

  const middleRange = Array.from(
    { length: rightSibling - leftSibling + 1 },
    (_, idx) => leftSibling + idx,
  );
  return [1, 'ellipsis-start', ...middleRange, 'ellipsis-end', safeTotal];
}

export interface PaginationProps extends HTMLAttributes<HTMLElement> {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  siblingCount?: number;
  compact?: boolean;
  totalItems?: number;
  pageSize?: number;
  previousLabel?: string;
  nextLabel?: string;
  'aria-label'?: string;
}

const BTN_BASE =
  'ol-hit-expand ol-tabular inline-flex h-[var(--ol-size-control-sm)] min-w-[var(--ol-size-control-sm)] items-center justify-center rounded-control border border-transparent px-2 text-xs font-medium select-none cursor-pointer transition-[background-color,border-color,color] duration-[var(--ol-duration-fast)] ease-standard disabled:pointer-events-none disabled:opacity-40';

export function Pagination({
  page,
  totalPages,
  onPageChange,
  siblingCount = 1,
  compact = false,
  totalItems,
  pageSize,
  previousLabel = 'Previous page',
  nextLabel = 'Next page',
  'aria-label': ariaLabel = 'Pagination',
  className,
  ...props
}: PaginationProps) {
  const safeTotal = Math.max(1, totalPages);
  const safePage = Math.min(Math.max(1, page), safeTotal);
  const tokens = buildPageWindow(safePage, safeTotal, siblingCount);

  const rangeStart =
    totalItems !== undefined && pageSize !== undefined && totalItems > 0
      ? (safePage - 1) * pageSize + 1
      : null;
  const rangeEnd =
    rangeStart !== null && totalItems !== undefined && pageSize !== undefined
      ? Math.min(safePage * pageSize, totalItems)
      : null;

  return (
    <nav
      aria-label={ariaLabel}
      className={cn('flex flex-wrap items-center justify-between gap-3 text-xs', className)}
      {...props}
    >
      {rangeStart !== null && rangeEnd !== null && totalItems !== undefined && (
        <span className="ol-tabular text-fg-muted">
          Showing <span className="font-medium text-fg">{rangeStart}</span>–
          <span className="font-medium text-fg">{rangeEnd}</span> of{' '}
          <span className="font-medium text-fg">{totalItems}</span>
        </span>
      )}

      <div className="ms-auto flex items-center gap-1">
        <button
          type="button"
          onClick={() => onPageChange(safePage - 1)}
          disabled={safePage <= 1}
          aria-label={previousLabel}
          className={cn(
            BTN_BASE,
            'border-border text-fg-muted hover:border-border-strong hover:bg-fill-subtle hover:text-fg',
          )}
        >
          <ChevronLeft aria-hidden="true" className="size-3.5 rtl:-scale-x-100" />
        </button>

        {compact ? (
          <span className="ol-tabular px-2.5 text-xs font-medium text-fg-muted">
            <span className="text-fg">{safePage}</span> / {safeTotal}
          </span>
        ) : (
          <ol className="m-0 flex items-center gap-1 p-0 list-none">
            {tokens.map((token) => {
              if (token === 'ellipsis-start' || token === 'ellipsis-end') {
                return (
                  <li
                    key={token}
                    aria-hidden="true"
                    className="inline-flex h-[var(--ol-size-control-sm)] w-7 items-center justify-center text-fg-subtle"
                  >
                    <MoreHorizontal className="size-3.5" />
                  </li>
                );
              }

              const isCurrent = token === safePage;
              return (
                <li key={`page-${token}`}>
                  <button
                    type="button"
                    onClick={() => onPageChange(token)}
                    aria-current={isCurrent ? 'page' : undefined}
                    className={cn(
                      BTN_BASE,
                      isCurrent
                        ? 'border-border-strong bg-surface text-fg shadow-xs'
                        : 'text-fg-muted hover:bg-fill-subtle hover:text-fg',
                    )}
                  >
                    {token}
                  </button>
                </li>
              );
            })}
          </ol>
        )}

        <button
          type="button"
          onClick={() => onPageChange(safePage + 1)}
          disabled={safePage >= safeTotal}
          aria-label={nextLabel}
          className={cn(
            BTN_BASE,
            'border-border text-fg-muted hover:border-border-strong hover:bg-fill-subtle hover:text-fg',
          )}
        >
          <ChevronRight aria-hidden="true" className="size-3.5 rtl:-scale-x-100" />
        </button>
      </div>
    </nav>
  );
}
