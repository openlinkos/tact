import { Menu as BaseMenu } from '@base-ui/react/menu';
import { Check, ChevronDown } from 'lucide-react';
import {
  type AnchorHTMLAttributes,
  type MouseEventHandler,
  type ReactElement,
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

export type NavTabsOverflowMode = 'priority' | 'scroll';

export interface NavTabItem {
  id: string;
  label: ReactNode;
  href: string;
  icon?: ReactNode;
  count?: number | string;
  current?: boolean;
  disabled?: boolean;
  target?: string;
  rel?: string;
  onClick?: MouseEventHandler<HTMLAnchorElement>;
}

export type NavTabLinkProps = AnchorHTMLAttributes<HTMLAnchorElement> & {
  'data-current'?: string;
};

export interface NavTabsProps {
  items: readonly NavTabItem[];
  /** Active item id; if omitted, uses `item.current === true`. */
  activeId?: string;
  ariaLabel: string;
  /**
   * Overflow handling: `'priority'` (default desktop Priority+ More menu) or `'scroll'`
   * (horizontal scroll with fade masks). Mutually exclusive per HIG.
   * @default 'priority'
   */
  overflowMode?: NavTabsOverflowMode;
  /**
   * Automatically promote the active item into the last visible slot when it would
   * otherwise overflow into the More menu. When `false`, the More trigger displays
   * an active underline indicator instead.
   * @default true
   */
  promoteActive?: boolean;
  moreLabel?: string;
  /** Optional custom router link renderer (must return an `<a href>` element). */
  renderLink?: (item: NavTabItem, props: NavTabLinkProps) => ReactElement;
  className?: string;
}

interface OverflowLayout {
  visibleIndices: number[];
  overflowIndices: number[];
}

function sameIndices(a: readonly number[], b: readonly number[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i] !== b[i]) return false;
  }
  return true;
}

function getLogicalScrollStart(el: HTMLElement): number {
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  if (maxScroll === 0) return 0;
  const isRtl = typeof window !== 'undefined' && window.getComputedStyle(el).direction === 'rtl';
  if (!isRtl) return el.scrollLeft;
  return el.scrollLeft <= 0 ? Math.abs(el.scrollLeft) : maxScroll - el.scrollLeft;
}

function renderItemBody(item: NavTabItem, isCurrent: boolean) {
  return (
    <span className="ol-nav-tab-pill inline-flex items-center justify-center gap-1.5 rounded-sm px-2.5 py-1.5">
      {item.icon !== undefined && item.icon !== null && (
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex shrink-0 items-center transition-colors duration-[var(--ol-duration-fast)] [&_svg]:size-4',
            isCurrent ? 'text-fg' : 'text-fg-subtle group-hover/navlink:text-fg-muted',
          )}
        >
          {item.icon}
        </span>
      )}
      <span className="inline-flex items-center">{item.label}</span>
      {item.count !== undefined && (
        <span className="inline-flex items-center justify-center rounded-full bg-fill-subtle px-1.5 py-0.5 text-[11px] leading-none font-medium text-fg-muted tabular-nums">
          {item.count}
        </span>
      )}
    </span>
  );
}

/**
 * Route-level horizontal navigation bar built on native `<nav><ul><li><a href aria-current="page">`.
 * - Pure navigation link semantics (no tablist semantics on links); preserves Cmd/Ctrl+Click,
 *   middle-click, right-click, and linear Tab focus order.
 * - Priority+ `More` overflow menu (`ResizeObserver` + `document.fonts.ready`) with active-item promotion.
 * - Strict CSP zero inline styles, zero bold layout shift, full RTL logical properties, 44px coarse hit target.
 */
export function NavTabs({
  items,
  activeId,
  ariaLabel,
  overflowMode = 'priority',
  promoteActive = true,
  moreLabel = 'More',
  renderLink,
  className,
}: NavTabsProps) {
  const navRef = useRef<HTMLElement | null>(null);
  const scrollListRef = useRef<HTMLUListElement | null>(null);
  const measureItemRefs = useRef<Array<HTMLSpanElement | null>>([]);
  const measureMoreRef = useRef<HTMLSpanElement | null>(null);

  const activeIndex = useMemo(() => {
    if (activeId !== undefined) {
      return items.findIndex((item) => item.id === activeId);
    }
    return items.findIndex((item) => Boolean(item.current));
  }, [items, activeId]);

  const allIndices = useMemo(() => items.map((_, idx) => idx), [items]);
  const [layout, setLayout] = useState<OverflowLayout>(() => ({
    visibleIndices: allIndices,
    overflowIndices: [],
  }));

  const itemsSig = items
    .map(
      (item) =>
        `${item.id}:${typeof item.label === 'string' || typeof item.label === 'number' ? item.label : ''}:${item.count ?? ''}`,
    )
    .join('|');

  const recomputeOverflow = useCallback(() => {
    void itemsSig;
    if (overflowMode !== 'priority') {
      setLayout((prev) =>
        prev.overflowIndices.length === 0 && sameIndices(prev.visibleIndices, allIndices)
          ? prev
          : { visibleIndices: allIndices, overflowIndices: [] },
      );
      return;
    }

    const navEl = navRef.current;
    if (!navEl) return;
    const availableWidth = navEl.clientWidth;
    if (availableWidth <= 0) return;

    const gap = 2;
    const widths: number[] = items.map((_, i) => measureItemRefs.current[i]?.offsetWidth ?? 0);
    const totalWidth = widths.reduce((acc, w) => acc + w, 0) + Math.max(0, items.length - 1) * gap;

    let visible: number[];
    let overflow: number[];

    if (totalWidth <= availableWidth + 1) {
      visible = items.map((_, idx) => idx);
      overflow = [];
    } else {
      const moreWidth = measureMoreRef.current?.offsetWidth ?? 84;
      const budget = Math.max(0, availableWidth - moreWidth - gap);

      visible = [];
      overflow = [];
      let used = 0;

      for (let i = 0; i < items.length; i += 1) {
        const w = widths[i] ?? 0;
        const nextUsed = visible.length === 0 ? w : used + gap + w;
        if (nextUsed <= budget) {
          visible.push(i);
          used = nextUsed;
        } else {
          overflow.push(i);
        }
      }

      if (promoteActive && activeIndex !== -1 && overflow.includes(activeIndex)) {
        const activeWidth = widths[activeIndex] ?? 0;
        if (activeWidth <= budget) {
          overflow = overflow.filter((idx) => idx !== activeIndex);
          while (visible.length > 0 && used + gap + activeWidth > budget) {
            const displaced = visible.pop();
            if (displaced === undefined) break;
            const dw = widths[displaced] ?? 0;
            used = Math.max(0, used - dw - (visible.length > 0 ? gap : 0));
            overflow.unshift(displaced);
          }
          visible.push(activeIndex);
        }
      }
    }

    setLayout((prev) =>
      sameIndices(prev.visibleIndices, visible) && sameIndices(prev.overflowIndices, overflow)
        ? prev
        : { visibleIndices: visible, overflowIndices: overflow },
    );
  }, [items, itemsSig, overflowMode, promoteActive, activeIndex, allIndices]);

  const syncScrollEdges = useCallback(() => {
    if (overflowMode !== 'scroll') return;
    const el = scrollListRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const logicalStart = getLogicalScrollStart(el);
    if (maxScroll > 1 && logicalStart > 1) {
      el.dataset.scrollStart = 'true';
    } else {
      delete el.dataset.scrollStart;
    }
    if (maxScroll > 1 && maxScroll - logicalStart > 1) {
      el.dataset.scrollEnd = 'true';
    } else {
      delete el.dataset.scrollEnd;
    }
  }, [overflowMode]);

  useLayoutEffect(() => {
    recomputeOverflow();
    syncScrollEdges();
  }, [recomputeOverflow, syncScrollEdges]);

  useEffect(() => {
    const navEl = navRef.current;
    if (!navEl) return;
    let disposed = false;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            recomputeOverflow();
            syncScrollEdges();
          })
        : null;

    if (ro) {
      ro.observe(navEl);
      for (const el of measureItemRefs.current) {
        if (el) ro.observe(el);
      }
      if (measureMoreRef.current) ro.observe(measureMoreRef.current);
      if (scrollListRef.current) ro.observe(scrollListRef.current);
    }

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) {
          recomputeOverflow();
          syncScrollEdges();
        }
      });
    }

    return () => {
      disposed = true;
      ro?.disconnect();
    };
  }, [recomputeOverflow, syncScrollEdges]);

  const visibleIndices = overflowMode === 'priority' ? layout.visibleIndices : allIndices;
  const overflowIndices = overflowMode === 'priority' ? layout.overflowIndices : [];
  const hasOverflowActive = overflowIndices.includes(activeIndex);

  const renderVisibleItem = (idx: number) => {
    const item = items[idx];
    if (!item) return null;
    const isCurrent = idx === activeIndex;

    const baseClasses = cn(
      'ol-nav-tab-link group/navlink relative inline-flex shrink-0 items-center justify-center whitespace-nowrap px-0.5 pb-1.5 text-sm font-medium tracking-[-0.005em] outline-none select-none',
      'transition-colors duration-[var(--ol-duration-fast)] ease-standard',
      'focus-visible:-outline-offset-2',
      item.disabled
        ? 'cursor-not-allowed text-fg-muted opacity-45'
        : isCurrent
          ? 'cursor-pointer text-fg'
          : 'cursor-pointer text-fg-muted hover:text-fg',
    );

    if (item.disabled) {
      return (
        <li key={item.id} className="inline-flex shrink-0">
          <span aria-disabled="true" className={baseClasses}>
            {renderItemBody(item, false)}
          </span>
        </li>
      );
    }

    const linkProps: NavTabLinkProps = {
      href: item.href,
      'aria-current': isCurrent ? 'page' : undefined,
      'data-current': isCurrent ? 'true' : undefined,
      target: item.target,
      rel: item.rel,
      onClick: item.onClick,
      className: baseClasses,
      children: renderItemBody(item, isCurrent),
    };

    return (
      <li key={item.id} className="inline-flex shrink-0">
        {renderLink ? renderLink(item, linkProps) : <a {...linkProps} />}
      </li>
    );
  };

  return (
    <nav
      ref={navRef}
      aria-label={ariaLabel}
      data-overflow-mode={overflowMode}
      className={cn(
        'ol-nav-tabs relative flex min-w-0 max-w-full items-center gap-0.5 pt-1',
        className,
      )}
    >
      {/* Off-flow non-focusable mirror for Priority+ width measurement (zero inline styles) */}
      {overflowMode === 'priority' && (
        <div
          aria-hidden="true"
          className="ol-nav-tabs-measure flex flex-nowrap items-center gap-0.5"
        >
          {items.map((item, idx) => (
            <span
              key={item.id}
              ref={(el) => {
                measureItemRefs.current[idx] = el;
              }}
              className="ol-nav-tab-link inline-flex shrink-0 items-center justify-center whitespace-nowrap px-0.5 pb-1.5 text-sm font-medium tracking-[-0.005em]"
            >
              {renderItemBody(item, false)}
            </span>
          ))}
          <span
            ref={measureMoreRef}
            className="ol-nav-tabs-more inline-flex shrink-0 items-center justify-center whitespace-nowrap px-0.5 pb-1.5 text-sm font-medium tracking-[-0.005em]"
          >
            <span className="ol-nav-tab-pill inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5">
              <span>{moreLabel}</span>
              <ChevronDown className="size-3.5" aria-hidden="true" />
            </span>
          </span>
        </div>
      )}

      <ul
        ref={scrollListRef}
        onScroll={overflowMode === 'scroll' ? syncScrollEdges : undefined}
        className={cn(
          'ol-nav-tabs-list m-0 flex min-w-0 list-none flex-nowrap items-center gap-0.5 p-0',
          overflowMode === 'scroll'
            ? 'ol-tabs-scroll flex-1 overflow-x-auto overscroll-x-contain'
            : 'overflow-hidden',
        )}
      >
        {visibleIndices.map(renderVisibleItem)}
      </ul>

      {overflowMode === 'priority' && overflowIndices.length > 0 && (
        <BaseMenu.Root>
          <BaseMenu.Trigger
            data-active={hasOverflowActive ? 'true' : undefined}
            className={cn(
              'ol-nav-tabs-more group/navlink relative inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap px-0.5 pb-1.5 text-sm font-medium tracking-[-0.005em] outline-none select-none',
              'transition-colors duration-[var(--ol-duration-fast)] ease-standard focus-visible:-outline-offset-2',
              hasOverflowActive ? 'text-fg' : 'text-fg-muted hover:text-fg',
            )}
          >
            <span className="ol-nav-tab-pill inline-flex items-center gap-1 rounded-sm px-2.5 py-1.5">
              <span>{moreLabel}</span>
              <ChevronDown className="size-3.5 text-fg-subtle" aria-hidden="true" />
            </span>
          </BaseMenu.Trigger>

          <BaseMenu.Portal>
            <BaseMenu.Positioner
              side="bottom"
              align="end"
              sideOffset={6}
              collisionPadding={12}
              className="z-[var(--ol-z-dropdown)] outline-none"
            >
              <BaseMenu.Popup
                data-ol-radius="lg"
                data-ol-inset="1-5"
                className={cn(
                  'ol-glass-regular ol-concentric-parent min-w-48 p-1.5 text-sm text-fg outline-none',
                  'origin-[var(--transform-origin)] transition-[transform,opacity] duration-[var(--ol-duration-fast)] ease-enter',
                  'data-[starting-style]:scale-[0.95] data-[starting-style]:opacity-0 data-[ending-style]:scale-[0.95] data-[ending-style]:opacity-0',
                )}
              >
                {overflowIndices.map((idx) => {
                  const item = items[idx];
                  if (!item) return null;
                  const isCurrent = idx === activeIndex;

                  const menuItemClass = cn(
                    'ol-concentric-child flex w-full items-center justify-between gap-2 px-2.5 py-1.5 text-sm font-medium outline-none select-none cursor-pointer',
                    'transition-colors duration-[var(--ol-duration-instant)] ease-standard',
                    'data-[highlighted]:bg-fill-hover data-[disabled]:pointer-events-none data-[disabled]:opacity-45',
                    isCurrent ? 'text-fg' : 'text-fg-muted data-[highlighted]:text-fg',
                  );

                  const menuInner = (
                    <>
                      <span className="inline-flex min-w-0 items-center gap-2">
                        {isCurrent ? (
                          <Check
                            className="size-3.5 shrink-0 text-accent-text"
                            aria-hidden="true"
                          />
                        ) : item.icon !== undefined && item.icon !== null ? (
                          <span
                            aria-hidden="true"
                            className="inline-flex shrink-0 items-center text-fg-subtle [&_svg]:size-3.5"
                          >
                            {item.icon}
                          </span>
                        ) : (
                          <span aria-hidden="true" className="inline-block size-3.5 shrink-0" />
                        )}
                        <span className="truncate">{item.label}</span>
                      </span>
                      {item.count !== undefined && (
                        <span className="shrink-0 rounded-full bg-fill-subtle px-1.5 py-0.5 text-[11px] leading-none text-fg-muted tabular-nums">
                          {item.count}
                        </span>
                      )}
                    </>
                  );

                  if (item.disabled) {
                    return (
                      <BaseMenu.Item key={item.id} disabled className={menuItemClass}>
                        {menuInner}
                      </BaseMenu.Item>
                    );
                  }

                  const anchorProps: NavTabLinkProps = {
                    href: item.href,
                    'aria-current': isCurrent ? 'page' : undefined,
                    'data-current': isCurrent ? 'true' : undefined,
                    target: item.target,
                    rel: item.rel,
                    onClick: item.onClick,
                  };

                  return (
                    <BaseMenu.Item
                      key={item.id}
                      nativeButton={false}
                      render={renderLink ? renderLink(item, anchorProps) : <a {...anchorProps} />}
                      className={menuItemClass}
                    >
                      {menuInner}
                    </BaseMenu.Item>
                  );
                })}
              </BaseMenu.Popup>
            </BaseMenu.Positioner>
          </BaseMenu.Portal>
        </BaseMenu.Root>
      )}
    </nav>
  );
}
