import { ArrowDown, ArrowUp, ArrowUpDown, Inbox, Search, X } from 'lucide-react';
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { ClearableInput } from '@/components/ui/field';
import { cn } from '@/lib/utils';

export type SortDirection = 'asc' | 'desc';

export interface Column<T> {
  key: string;
  header: ReactNode;
  render: (row: T) => ReactNode;
  value?: (row: T) => string | number | boolean | null | undefined;
  sortable?: boolean;
  searchable?: boolean;
  align?: 'left' | 'right' | 'center';
  widthClass?: string;
  primary?: boolean;
  phone?: 'show' | 'hide';
}

export interface BulkAction<T> {
  id: string;
  label: ReactNode;
  variant?: 'secondary' | 'danger' | 'primary';
  onAction: (selectedRows: readonly T[]) => void;
}

export interface DataTableProps<T> {
  rows: readonly T[];
  columns: readonly Column<T>[];
  rowKey: (row: T) => string;
  /** Accessible table name (`aria-label` on `<table>`). */
  label?: string;
  locale?: string;
  searchPlaceholder?: string;
  searchable?: boolean;
  filters?: ReactNode;
  actions?: ReactNode;
  bulkActions?: readonly BulkAction<T>[];
  pageSize?: number;
  loading?: boolean;
  /** Show a non-destructive 2px refetch indicator while keeping existing rows visible. */
  fetching?: boolean;
  error?: string | null;
  empty?: ReactNode;
  emptyDescription?: ReactNode;
  emptyAction?: ReactNode;
  emptyFiltered?: ReactNode;
  resetFilterLabel?: string;
  clearSelectionLabel?: string;
  clearSearchLabel?: string;
  onRowClick?: (row: T) => void;
  defaultSort?: { key: string; direction: SortDirection } | null;
  selectAllLabel?: string;
  selectRowLabel?: (key: string) => string;
  selectedLabel?: (count: number) => string;
  prevLabel?: string;
  nextLabel?: string;
  sortLabel?: string;
  sortAscLabel?: string;
  sortDescLabel?: string;
  sortDirectionLabel?: string;
  className?: string;
}

const INTERACTIVE_CHILD_SELECTOR =
  'a, button, input, select, textarea, label, summary, [role="button"], [role="link"], [role="checkbox"], [role="radio"], [role="switch"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], [role="option"], [role="tab"], [role="treeitem"], [role="slider"], [role="spinbutton"], [role="combobox"], [role="textbox"], [role="searchbox"], [contenteditable=""], [contenteditable="true"], [contenteditable="plaintext-only"]';

const SKELETON_ROWS = [0, 1, 2, 3] as const;
const SKELETON_TEXT_WIDTHS = ['w-3/4', 'w-2/3', 'w-4/5', 'w-3/5'] as const;

function isEmptySortValue(v: string | number | boolean | null | undefined): boolean {
  return (
    v === null || v === undefined || v === '' || (typeof v === 'number' && !Number.isFinite(v))
  );
}

export function DataTable<T>({
  rows,
  columns,
  rowKey,
  label,
  locale = 'en',
  searchPlaceholder = 'Filter rows...',
  searchable = true,
  filters,
  actions,
  bulkActions = [],
  pageSize = 20,
  loading = false,
  fetching = false,
  error = null,
  empty = 'No records found.',
  emptyDescription,
  emptyAction,
  emptyFiltered,
  resetFilterLabel = 'Reset filter',
  clearSelectionLabel = 'Clear',
  clearSearchLabel = 'Clear search',
  onRowClick,
  defaultSort = null,
  selectAllLabel = 'Select all rows on page',
  selectRowLabel = (key) => `Select ${key}`,
  selectedLabel = (count) => `${count} selected`,
  prevLabel = 'Prev',
  nextLabel = 'Next',
  sortLabel = 'Sort by',
  sortAscLabel = 'Ascending',
  sortDescLabel = 'Descending',
  sortDirectionLabel = 'Toggle sort direction',
  className,
}: DataTableProps<T>) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: string; direction: SortDirection } | null>(defaultSort);
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(() => new Set());
  const headerCheckboxRef = useRef<HTMLInputElement | null>(null);
  const mobileCheckboxRef = useRef<HTMLInputElement | null>(null);

  const collator = useMemo(
    () => new Intl.Collator(locale, { numeric: true, sensitivity: 'base' }),
    [locale],
  );

  // Prune selection when rows change
  useEffect(() => {
    const valid = new Set(rows.map(rowKey));
    setSelected((prev) => {
      let changed = false;
      const next = new Set<string>();
      for (const k of prev) {
        if (valid.has(k)) {
          next.add(k);
        } else {
          changed = true;
        }
      }
      return changed ? next : prev;
    });
  }, [rows, rowKey]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    const searchCols = columns.filter((c) => c.searchable !== false && c.value);
    return rows.filter((row) =>
      searchCols.some((col) => {
        const val = col.value?.(row);
        return val !== null && val !== undefined && String(val).toLowerCase().includes(q);
      }),
    );
  }, [rows, columns, query]);

  const sorted = useMemo(() => {
    if (!sort) return filtered;
    const col = columns.find((c) => c.key === sort.key);
    if (!col?.value) return filtered;
    const getter = col.value;
    const copy = [...filtered];
    copy.sort((a, b) => {
      const av = getter(a);
      const bv = getter(b);
      const aEmpty = isEmptySortValue(av);
      const bEmpty = isEmptySortValue(bv);
      // Empty / null values always sort last regardless of direction
      if (aEmpty && bEmpty) return 0;
      if (aEmpty) return 1;
      if (bEmpty) return -1;

      let cmp = 0;
      if (typeof av === 'number' && typeof bv === 'number') {
        cmp = av - bv;
      } else {
        cmp = collator.compare(String(av), String(bv));
      }
      return sort.direction === 'asc' ? cmp : -cmp;
    });
    return copy;
  }, [filtered, sort, columns, collator]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return sorted.slice(start, start + pageSize);
  }, [sorted, safePage, pageSize]);

  const hasBulk = bulkActions.length > 0;
  const sortableColumns = useMemo(() => columns.filter((c) => c.sortable && c.value), [columns]);
  const pageKeys = useMemo(() => pageRows.map(rowKey), [pageRows, rowKey]);
  const selectedOnPage = pageKeys.filter((k) => selected.has(k)).length;
  const allOnPage = pageKeys.length > 0 && selectedOnPage === pageKeys.length;
  const someOnPage = selectedOnPage > 0 && !allOnPage;
  const isFilteredEmpty = rows.length > 0 && filtered.length === 0 && query.trim().length > 0;

  useEffect(() => {
    if (headerCheckboxRef.current) {
      headerCheckboxRef.current.indeterminate = someOnPage;
    }
    if (mobileCheckboxRef.current) {
      mobileCheckboxRef.current.indeterminate = someOnPage;
    }
  }, [someOnPage]);

  const selectedRows = useMemo(
    () => rows.filter((r) => selected.has(rowKey(r))),
    [rows, selected, rowKey],
  );

  const toggleSort = (key: string) => {
    setPage(1);
    setSort((prev) => {
      if (!prev || prev.key !== key) return { key, direction: 'asc' };
      if (prev.direction === 'asc') return { key, direction: 'desc' };
      return null;
    });
  };

  const toggleAllOnPage = () => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (allOnPage) {
        for (const k of pageKeys) next.delete(k);
      } else {
        for (const k of pageKeys) next.add(k);
      }
      return next;
    });
  };

  const toggleRow = (key: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const clearSelection = () => {
    setSelected(new Set());
  };

  const handleBulkBarKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      event.stopPropagation();
      clearSelection();
    }
  };

  return (
    <div className={cn('flex min-w-0 flex-col gap-3.5', className)}>
      {(searchable || filters || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex max-w-full flex-wrap items-center gap-2.5">
            {searchable && (
              <ClearableInput
                size="sm"
                type="search"
                data-page-search=""
                aria-label={searchPlaceholder}
                placeholder={searchPlaceholder}
                clearLabel={clearSearchLabel}
                value={query}
                onValueChange={(next) => {
                  setQuery(next);
                  setPage(1);
                }}
                startAddon={<Search aria-hidden="true" />}
                endAddon={
                  !query ? (
                    <kbd className="ol-kbd rounded-xs border border-border bg-fill px-1 font-mono text-[11px] text-fg-subtle">
                      /
                    </kbd>
                  ) : undefined
                }
                groupClassName="w-64 max-w-full"
              />
            )}
            {filters}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </div>
      )}

      {hasBulk && selectedRows.length > 0 && (
        <section
          aria-label={selectedLabel(selectedRows.length)}
          onKeyDown={handleBulkBarKeyDown}
          className="ol-pill-accent flex flex-wrap items-center justify-between gap-2 rounded-control border px-3.5 py-2 text-sm"
        >
          <span aria-live="polite" className="font-medium text-accent-text-strong tabular-nums">
            {selectedLabel(selectedRows.length)}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {bulkActions.map((ba) => (
              <Button
                key={ba.id}
                size="xs"
                variant={ba.variant ?? 'secondary'}
                onClick={() => ba.onAction(selectedRows)}
              >
                {ba.label}
              </Button>
            ))}
            <Button
              size="xs"
              variant="ghost"
              aria-label={clearSelectionLabel}
              onClick={clearSelection}
            >
              <X className="size-3.5" aria-hidden="true" />
              <span>{clearSelectionLabel}</span>
            </Button>
          </div>
        </section>
      )}

      {error && (
        <div
          role="alert"
          className="ol-pill-danger rounded-container border px-4 py-3 text-sm text-danger-text-strong"
        >
          {error}
        </div>
      )}

      <div
        data-ol-layer="content"
        className="ol-surface-card relative min-w-0 overflow-hidden rounded-container border border-border"
      >
        {fetching && !loading && (
          <div
            aria-hidden="true"
            className="ol-progress-indeterminate pointer-events-none absolute inset-x-0 top-0 z-10 h-0.5 bg-accent-solid"
          />
        )}

        {(hasBulk || sortableColumns.length > 0) && (
          <div className="hidden max-sm:flex flex-wrap items-center justify-between gap-2 border-b border-border bg-bg-subtle px-3.5 py-2.5 text-xs">
            {hasBulk && (
              <label className="ol-hit-expand inline-flex min-h-11 min-w-0 items-center gap-2 font-medium text-fg-muted cursor-pointer">
                <input
                  ref={mobileCheckboxRef}
                  type="checkbox"
                  aria-label={selectAllLabel}
                  checked={allOnPage}
                  onChange={toggleAllOnPage}
                  className="size-4 shrink-0 rounded-xs accent-[var(--ol-color-accent-solid)] cursor-pointer"
                />
                <span className="truncate">{selectAllLabel}</span>
              </label>
            )}
            {sortableColumns.length > 0 && (
              <div className="ms-auto flex max-w-full min-w-0 items-center gap-1.5">
                <select
                  aria-label={sortLabel}
                  value={sort?.key ?? ''}
                  onChange={(e) => {
                    const nextKey = e.target.value;
                    setPage(1);
                    if (!nextKey) {
                      setSort(null);
                    } else {
                      setSort((prev) => ({
                        key: nextKey,
                        direction: prev?.key === nextKey ? prev.direction : 'asc',
                      }));
                    }
                  }}
                  className="ol-control-input min-h-11 max-w-full min-w-0 rounded-control px-2.5 text-base sm:min-h-0 sm:h-[var(--ol-size-control-xs)] sm:text-xs text-fg"
                >
                  <option value="">{sortLabel}</option>
                  {sortableColumns.map((col) => (
                    <option key={col.key} value={col.key}>
                      {typeof col.header === 'string' || typeof col.header === 'number'
                        ? col.header
                        : col.key}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  disabled={!sort}
                  aria-label={
                    sort
                      ? `${sortDirectionLabel}: ${sort.direction === 'asc' ? sortAscLabel : sortDescLabel}`
                      : sortDirectionLabel
                  }
                  onClick={() => {
                    if (!sort) return;
                    setPage(1);
                    setSort({
                      key: sort.key,
                      direction: sort.direction === 'asc' ? 'desc' : 'asc',
                    });
                  }}
                  className="ol-control-input ol-hit-expand inline-flex min-h-11 shrink-0 items-center gap-1 rounded-control px-2.5 text-xs font-medium text-fg-muted transition-colors hover:text-fg disabled:cursor-not-allowed disabled:opacity-45 sm:min-h-0 sm:h-[var(--ol-size-control-xs)] cursor-pointer"
                >
                  {sort ? (
                    sort.direction === 'asc' ? (
                      <>
                        <ArrowUp className="size-3.5 text-accent-text" aria-hidden="true" />
                        <span>{sortAscLabel}</span>
                      </>
                    ) : (
                      <>
                        <ArrowDown className="size-3.5 text-accent-text" aria-hidden="true" />
                        <span>{sortDescLabel}</span>
                      </>
                    )
                  ) : (
                    <ArrowUpDown className="size-3.5 opacity-50" aria-hidden="true" />
                  )}
                </button>
              </div>
            )}
          </div>
        )}

        <div className="min-w-0 overflow-x-auto">
          <table
            aria-label={label}
            className="w-full border-collapse text-start text-sm max-sm:block"
          >
            <thead className="ol-table-sticky-head sticky top-0 z-[2] bg-bg-subtle text-[11px] font-medium uppercase tracking-[0.04em] text-fg-muted max-sm:hidden">
              <tr>
                {hasBulk && (
                  <th scope="col" className="w-10 px-4 py-2.5 text-center">
                    <input
                      ref={headerCheckboxRef}
                      type="checkbox"
                      aria-label={selectAllLabel}
                      checked={allOnPage}
                      onChange={toggleAllOnPage}
                      className="size-3.5 rounded-xs accent-[var(--ol-color-accent-solid)] cursor-pointer"
                    />
                  </th>
                )}
                {columns.map((col) => {
                  const isSorted = sort?.key === col.key;
                  const ariaSort = isSorted
                    ? sort.direction === 'asc'
                      ? 'ascending'
                      : 'descending'
                    : col.sortable
                      ? 'none'
                      : undefined;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={ariaSort}
                      className={cn(
                        'px-4 py-2.5 whitespace-nowrap',
                        col.align === 'right' && 'text-end tabular-nums',
                        col.align === 'center' && 'text-center',
                        col.widthClass,
                      )}
                    >
                      {col.sortable && col.value ? (
                        <button
                          type="button"
                          onClick={() => toggleSort(col.key)}
                          className={cn(
                            'inline-flex items-center gap-1 font-medium uppercase tracking-[0.04em] text-fg-muted transition-colors hover:text-fg cursor-pointer',
                            col.align === 'right' && 'justify-end',
                            col.align === 'center' && 'justify-center',
                          )}
                        >
                          <span>{col.header}</span>
                          {isSorted ? (
                            sort.direction === 'asc' ? (
                              <ArrowUp className="size-3 text-accent-text" aria-hidden="true" />
                            ) : (
                              <ArrowDown className="size-3 text-accent-text" aria-hidden="true" />
                            )
                          ) : (
                            <ArrowUpDown className="size-3 opacity-40" aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        col.header
                      )}
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody
              aria-busy={loading || undefined}
              className="divide-y divide-border/60 max-sm:block"
            >
              {loading &&
                SKELETON_ROWS.map((skeletonIdx) => (
                  <tr
                    key={skeletonIdx}
                    className="animate-pulse motion-reduce:animate-none max-sm:block max-sm:px-4 max-sm:py-3"
                  >
                    {hasBulk && (
                      <td className="w-10 px-4 py-3.5 text-center max-sm:hidden">
                        <div
                          aria-hidden="true"
                          className="ol-skeleton mx-auto size-3.5 rounded-xs bg-fill"
                        />
                      </td>
                    )}
                    {columns.map((col, colIdx) => {
                      const widthToken =
                        SKELETON_TEXT_WIDTHS[(skeletonIdx + colIdx) % SKELETON_TEXT_WIDTHS.length];
                      return (
                        <td
                          key={col.key}
                          className={cn(
                            'px-4 py-3.5 max-sm:block max-sm:px-0 max-sm:py-1',
                            col.phone === 'hide' && 'max-sm:hidden',
                            col.widthClass,
                          )}
                        >
                          {col.align === 'right' ? (
                            <div
                              aria-hidden="true"
                              className="ol-skeleton ms-auto h-3.5 w-16 rounded-sm bg-fill"
                            />
                          ) : col.align === 'center' ? (
                            <div
                              aria-hidden="true"
                              className="ol-skeleton mx-auto h-5 w-14 rounded-full bg-fill"
                            />
                          ) : (
                            <div
                              aria-hidden="true"
                              className={cn('ol-skeleton h-3.5 rounded-sm bg-fill', widthToken)}
                            />
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}

              {!loading && pageRows.length === 0 && (
                <tr className="max-sm:block">
                  <td
                    colSpan={columns.length + (hasBulk ? 1 : 0)}
                    className="px-6 py-12 text-center text-sm text-fg-muted max-sm:block"
                  >
                    {isFilteredEmpty ? (
                      (emptyFiltered ?? (
                        <div className="mx-auto flex max-w-sm flex-col items-center gap-2.5">
                          <span
                            aria-hidden="true"
                            className="inline-flex size-9 items-center justify-center rounded-container border border-border bg-bg-subtle text-fg-subtle"
                          >
                            <Search className="size-4" />
                          </span>
                          <p className="font-medium text-fg">No matching records</p>
                          <p className="text-xs text-fg-muted">
                            Try adjusting your search query or clear the active filter.
                          </p>
                          <Button
                            size="xs"
                            variant="secondary"
                            onClick={() => {
                              setQuery('');
                              setPage(1);
                            }}
                          >
                            {resetFilterLabel}
                          </Button>
                        </div>
                      ))
                    ) : typeof empty === 'string' ? (
                      <div className="mx-auto flex max-w-sm flex-col items-center gap-2">
                        <span
                          aria-hidden="true"
                          className="inline-flex size-9 items-center justify-center rounded-container border border-border bg-bg-subtle text-fg-subtle"
                        >
                          <Inbox className="size-4" />
                        </span>
                        <p className="font-medium text-fg">{empty}</p>
                        {emptyDescription && (
                          <p className="text-xs text-fg-muted">{emptyDescription}</p>
                        )}
                        {emptyAction && <div className="mt-1">{emptyAction}</div>}
                      </div>
                    ) : (
                      empty
                    )}
                  </td>
                </tr>
              )}

              {!loading &&
                pageRows.map((row) => {
                  const key = rowKey(row);
                  const isSelected = selected.has(key);
                  return (
                    <tr
                      key={key}
                      tabIndex={onRowClick ? 0 : undefined}
                      onClick={(event) => {
                        if (!onRowClick) return;
                        const target = event.target instanceof Element ? event.target : null;
                        if (!target || !event.currentTarget.contains(target)) {
                          return;
                        }
                        if (target.closest(INTERACTIVE_CHILD_SELECTOR)) {
                          return;
                        }
                        onRowClick(row);
                      }}
                      onKeyDown={(event) => {
                        if (!onRowClick) return;
                        if (event.key !== 'Enter' && event.key !== ' ') return;
                        const target = event.target instanceof Element ? event.target : null;
                        if (!target || !event.currentTarget.contains(target)) {
                          return;
                        }
                        if (
                          target !== event.currentTarget &&
                          target.closest(INTERACTIVE_CHILD_SELECTOR)
                        ) {
                          return;
                        }
                        event.preventDefault();
                        onRowClick(row);
                      }}
                      className={cn(
                        'transition-colors duration-[var(--ol-duration-instant)] ease-standard max-sm:block max-sm:px-4 max-sm:py-3',
                        onRowClick &&
                          'cursor-pointer hover:bg-fill-subtle/70 focus-visible:-outline-offset-2',
                        isSelected && 'bg-accent-bg/45',
                      )}
                    >
                      {hasBulk && (
                        <td className="w-10 px-4 py-3 text-center max-sm:inline-block max-sm:p-0 max-sm:me-2">
                          <input
                            type="checkbox"
                            aria-label={selectRowLabel(key)}
                            checked={isSelected}
                            onChange={() => toggleRow(key)}
                            className="size-3.5 rounded-xs accent-[var(--ol-color-accent-solid)] cursor-pointer"
                          />
                        </td>
                      )}
                      {columns.map((col) => (
                        <td
                          key={col.key}
                          data-primary={col.primary ? '' : undefined}
                          data-phone={col.phone}
                          className={cn(
                            'px-4 py-3 text-fg max-sm:flex max-sm:items-center max-sm:justify-between max-sm:gap-3 max-sm:px-0 max-sm:py-1',
                            col.phone === 'hide' && 'max-sm:hidden',
                            col.primary && 'max-sm:font-semibold',
                            col.align === 'right' && 'text-end tabular-nums',
                            col.align === 'center' && 'text-center',
                            col.widthClass,
                          )}
                        >
                          <span className="hidden shrink-0 text-xs font-medium text-fg-subtle max-sm:inline">
                            {col.header}
                          </span>
                          <span className="min-w-0 max-sm:break-all max-sm:text-end">
                            {col.render(row)}
                          </span>
                        </td>
                      ))}
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-xs text-fg-muted">
          <span className="font-mono tabular-nums">
            {safePage} / {totalPages} · {sorted.length}
          </span>
          <div className="flex items-center gap-1.5">
            <Button
              size="xs"
              variant="secondary"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              {prevLabel}
            </Button>
            <Button
              size="xs"
              variant="secondary"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            >
              {nextLabel}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
