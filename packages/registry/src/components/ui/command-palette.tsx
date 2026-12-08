import { Dialog as BaseDialog } from '@base-ui/react/dialog';
import { CornerDownLeft, Search } from 'lucide-react';
import { type ReactNode, useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { cn } from '@/lib/utils';

export interface PaletteItem {
  id: string;
  label: string;
  description?: string;
  group?: string;
  keywords?: readonly string[];
  shortcut?: string;
  icon?: ReactNode;
  onSelect: () => void;
}

export type PaletteProvider = (
  query: string,
  signal: AbortSignal,
) => Promise<readonly PaletteItem[]>;

export interface CommandPaletteProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  items: readonly PaletteItem[];
  providers?: readonly PaletteProvider[];
  title?: string;
  placeholder?: string;
  emptyText?: string;
  searchingText?: string;
  escLabel?: string;
  navigateLabel?: string;
  selectLabel?: string;
  className?: string;
}

export function useCommandPaletteShortcut(onOpen: () => void, enabled = true): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        onOpen();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onOpen, enabled]);
}

const EMPTY_PROVIDERS: readonly PaletteProvider[] = [];

export function CommandPalette({
  open,
  onOpenChange,
  items,
  providers = EMPTY_PROVIDERS,
  title = 'Command Palette',
  placeholder = 'Type a command or search...',
  emptyText = 'No matching commands.',
  searchingText = 'Searching...',
  escLabel = 'ESC',
  navigateLabel = 'Navigate',
  selectLabel = 'Select',
  className,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [asyncItems, setAsyncItems] = useState<readonly PaletteItem[]>([]);
  const [searching, setSearching] = useState(false);

  const listboxId = useId();
  const titleId = useId();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const optionRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setAsyncItems([]);
      setSearching(false);
    }
  }, [open]);

  useEffect(() => {
    if (!open || providers.length === 0) {
      setAsyncItems((prev) => (prev.length === 0 ? prev : []));
      setSearching(false);
      return;
    }

    const controller = new AbortController();
    setSearching(true);

    const timer = window.setTimeout(() => {
      void Promise.all(
        providers.map(async (provider) => {
          try {
            return await provider(query, controller.signal);
          } catch {
            return [];
          }
        }),
      ).then((results) => {
        if (controller.signal.aborted) return;
        const merged = results.flat().slice(0, 50);
        setAsyncItems(merged);
        setSearching(false);
      });
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, providers]);

  const filteredStatic = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) => {
      if (item.label.toLowerCase().includes(q)) return true;
      if (item.description?.toLowerCase().includes(q)) return true;
      if (item.group?.toLowerCase().includes(q)) return true;
      return item.keywords?.some((k) => k.toLowerCase().includes(q)) ?? false;
    });
  }, [items, query]);

  const combined = useMemo(() => {
    const seen = new Set<string>();
    const out: PaletteItem[] = [];
    for (const item of [...filteredStatic, ...asyncItems]) {
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push(item);
    }
    return out;
  }, [filteredStatic, asyncItems]);

  const groups = useMemo(() => {
    const map = new Map<string, PaletteItem[]>();
    for (const item of combined) {
      const groupName = item.group ?? '';
      const bucket = map.get(groupName);
      if (bucket) {
        bucket.push(item);
      } else {
        map.set(groupName, [item]);
      }
    }
    return Array.from(map.entries());
  }, [combined]);

  const clampedIndex =
    combined.length > 0 ? Math.max(0, Math.min(activeIndex, combined.length - 1)) : -1;
  const activeItem = clampedIndex >= 0 ? combined[clampedIndex] : undefined;

  useEffect(() => {
    if (!activeItem) return;
    const node = optionRefs.current.get(activeItem.id);
    if (node && typeof node.scrollIntoView === 'function') {
      node.scrollIntoView({ block: 'nearest' });
    }
  }, [activeItem]);

  const selectItem = useCallback(
    (item: PaletteItem) => {
      onOpenChange(false);
      item.onSelect();
    },
    [onOpenChange],
  );

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (combined.length > 0) {
        setActiveIndex((prev) => (prev + 1) % combined.length);
      }
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (combined.length > 0) {
        setActiveIndex((prev) => (prev - 1 + combined.length) % combined.length);
      }
    } else if (event.key === 'Enter' && activeItem) {
      event.preventDefault();
      selectItem(activeItem);
    }
  };

  let flatCursor = 0;

  return (
    <BaseDialog.Root open={open} onOpenChange={onOpenChange}>
      <BaseDialog.Portal>
        <BaseDialog.Backdrop className="fixed inset-0 z-[var(--ol-z-overlay)] bg-overlay backdrop-blur-[4px] transition-opacity duration-[var(--ol-duration-normal)] ease-standard data-[starting-style]:opacity-0 data-[ending-style]:opacity-0" />
        <BaseDialog.Viewport className="fixed inset-0 z-[var(--ol-z-overlay)] flex items-start justify-center px-4 pt-[13vh]">
          <BaseDialog.Popup
            aria-labelledby={titleId}
            initialFocus={inputRef}
            className={cn(
              'ol-glass-thick w-full max-w-xl overflow-hidden rounded-overlay text-fg outline-none',
              'transition-[transform,opacity] duration-[var(--ol-duration-normal)] ease-enter data-[starting-style]:scale-[0.97] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.97] data-[ending-style]:opacity-0',
              className,
            )}
          >
            <BaseDialog.Title id={titleId} className="sr-only">
              {title}
            </BaseDialog.Title>
            <div className="border-b border-border/70 p-2.5">
              <div className="ol-search-well flex items-center gap-3 rounded-control px-3.5 py-2.5">
                <Search
                  className="ol-search-icon size-4 shrink-0 text-fg-subtle"
                  aria-hidden="true"
                />
                <input
                  ref={inputRef}
                  type="text"
                  role="combobox"
                  data-ol-focus-delegated=""
                  aria-label={title}
                  aria-expanded={open}
                  aria-controls={listboxId}
                  aria-activedescendant={activeItem ? `${listboxId}-${activeItem.id}` : undefined}
                  aria-autocomplete="list"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleKeyDown}
                  placeholder={placeholder}
                  className="h-6 w-full bg-transparent text-[15px] tracking-[-0.01em] text-fg placeholder:text-fg-subtle focus:outline-none"
                />
                <kbd className="ol-kbd rounded-sm border border-border bg-fill px-1.5 py-0.5 font-mono text-[11px] font-medium text-fg-subtle">
                  {escLabel}
                </kbd>
              </div>
            </div>

            <div
              id={listboxId}
              role="listbox"
              aria-label={title}
              className="max-h-84 overflow-y-auto p-2"
            >
              {searching && combined.length === 0 && (
                <div className="px-3 py-8 text-center text-sm text-fg-muted">{searchingText}</div>
              )}

              {!searching && combined.length === 0 && (
                <div className="px-3 py-8 text-center text-sm text-fg-muted">{emptyText}</div>
              )}

              {groups.map(([groupName, groupItems]) => (
                <div key={groupName || '__default'} className="mb-2 last:mb-0">
                  {groupName && (
                    <div className="px-2.5 py-1.5 text-[11px] font-semibold uppercase tracking-[0.07em] text-fg-subtle">
                      {groupName}
                    </div>
                  )}
                  <div className="flex flex-col gap-0.5">
                    {groupItems.map((item) => {
                      const idx = flatCursor;
                      flatCursor += 1;
                      const isActive = idx === clampedIndex;
                      return (
                        <button
                          key={item.id}
                          id={`${listboxId}-${item.id}`}
                          ref={(el) => {
                            if (el) {
                              optionRefs.current.set(item.id, el);
                            } else {
                              optionRefs.current.delete(item.id);
                            }
                          }}
                          type="button"
                          role="option"
                          aria-selected={isActive}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => selectItem(item)}
                          className={cn(
                            'flex w-full items-center justify-between gap-3 rounded-control px-3 py-2 text-left text-sm transition-colors duration-[var(--ol-duration-instant)] ease-standard cursor-pointer',
                            isActive
                              ? 'bg-fill text-fg shadow-rim-specular'
                              : 'text-fg-muted hover:bg-fill-subtle hover:text-fg',
                          )}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            {item.icon && (
                              <span
                                className={cn(
                                  'shrink-0',
                                  isActive ? 'text-accent-text' : 'text-fg-subtle',
                                )}
                                aria-hidden="true"
                              >
                                {item.icon}
                              </span>
                            )}
                            <div className="min-w-0">
                              <div className="truncate font-medium tracking-[-0.01em] text-fg">
                                {item.label}
                              </div>
                              {item.description && (
                                <div className="truncate text-xs text-fg-muted">
                                  {item.description}
                                </div>
                              )}
                            </div>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5">
                            {item.shortcut && (
                              <kbd className="ol-kbd rounded-sm border border-border bg-surface px-1.5 py-0.5 font-mono text-[11px] text-fg-subtle">
                                {item.shortcut}
                              </kbd>
                            )}
                            {isActive && (
                              <CornerDownLeft
                                className="size-3.5 text-accent-text"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            <div className="flex items-center justify-between border-t border-border/70 bg-bg-subtle/50 px-4 py-2 text-[11px] text-fg-subtle">
              <div className="flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <kbd className="ol-kbd rounded-xs border border-border bg-surface px-1 font-mono text-[11px]">
                    ↑↓
                  </kbd>
                  <span>{navigateLabel}</span>
                </span>
                <span className="inline-flex items-center gap-1">
                  <kbd className="ol-kbd rounded-xs border border-border bg-surface px-1 font-mono text-[11px]">
                    ↵
                  </kbd>
                  <span>{selectLabel}</span>
                </span>
              </div>
              <span className="font-mono text-[11px] tabular-nums">{combined.length}</span>
            </div>
          </BaseDialog.Popup>
        </BaseDialog.Viewport>
      </BaseDialog.Portal>
    </BaseDialog.Root>
  );
}
