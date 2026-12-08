import { Tabs as BaseTabs } from '@base-ui/react/tabs';
import {
  Children,
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  isValidElement,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from 'react';
import { cn } from '@/lib/utils';

export type TabsActivationMode = 'automatic' | 'manual';

/** @deprecated Segmented controls moved to SegmentedControl; Tabs is underline-only. */
export type TabsListVariant = 'line' | 'segmented';

interface TabsConfigContextValue {
  activationMode: TabsActivationMode;
  stabilizeHeight: boolean;
}

const TabsConfigContext = createContext<TabsConfigContextValue>({
  activationMode: 'automatic',
  stabilizeHeight: false,
});

const TabsStableStackContext = createContext<boolean>(false);

export interface TabsProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseTabs.Root>, 'className'> {
  /**
   * Controls whether arrow-key navigation immediately activates the focused tab
   * (`'automatic'`, best for instant client-ready panels <50ms) or requires
   * Enter/Space (`'manual'`, required for async fetches or heavy panel work).
   * @default 'automatic'
   */
  activationMode?: TabsActivationMode;
  /**
   * Locks total tab panel height to the tallest panel via CSS Grid `1 / 1` stacking.
   * Inactive panels stay mounted with `inert`, `aria-hidden`, and `visibility: hidden`
   * so switching tabs causes `0px` vertical layout jump.
   * @default false
   */
  stabilizeHeight?: boolean;
  className?: string;
}

export function Tabs({
  activationMode = 'automatic',
  stabilizeHeight = false,
  className,
  children,
  ...props
}: TabsProps) {
  const ctxValue = useMemo(
    () => ({ activationMode, stabilizeHeight }),
    [activationMode, stabilizeHeight],
  );
  return (
    <TabsConfigContext.Provider value={ctxValue}>
      <BaseTabs.Root
        data-stabilize-height={stabilizeHeight ? 'true' : undefined}
        className={cn('min-w-0', stabilizeHeight && 'ol-tabs-root-stable', className)}
        {...props}
      >
        {children}
      </BaseTabs.Root>
    </TabsConfigContext.Provider>
  );
}

function getLogicalScrollStart(el: HTMLElement): number {
  const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
  if (maxScroll === 0) return 0;
  const isRtl = typeof window !== 'undefined' && window.getComputedStyle(el).direction === 'rtl';
  if (!isRtl) return el.scrollLeft;
  return el.scrollLeft <= 0 ? Math.abs(el.scrollLeft) : maxScroll - el.scrollLeft;
}

function containsTabsIndicator(nodes: ReactNode): boolean {
  for (const child of Children.toArray(nodes)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === TabsIndicator || child.type === BaseTabs.Indicator) {
      return true;
    }
    if (child.type === Fragment && containsTabsIndicator(child.props.children)) {
      return true;
    }
  }
  return false;
}

export interface TabsListProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseTabs.List>, 'className'> {
  /** Overrides `activationMode` from parent `Tabs`. */
  activationMode?: TabsActivationMode;
  /**
   * @deprecated OpenLinkOS v3 Tabs is underline-only. Use `SegmentedControl` for
   * 2–5 option mutually exclusive mode toggles without tabpanels.
   */
  variant?: TabsListVariant;
  className?: string;
}

export function TabsList({
  activationMode,
  activateOnFocus,
  variant: _deprecatedVariant,
  className,
  children,
  onFocus,
  onScroll,
  ...props
}: TabsListProps) {
  const rootConfig = useContext(TabsConfigContext);
  const resolvedActivateOnFocus =
    activateOnFocus ?? (activationMode ?? rootConfig.activationMode) === 'automatic';

  const listRef = useRef<HTMLDivElement | null>(null);
  const hasExplicitIndicator = useMemo(() => containsTabsIndicator(children), [children]);

  const syncScrollEdges = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const maxScroll = Math.max(0, el.scrollWidth - el.clientWidth);
    const logicalStart = getLogicalScrollStart(el);
    const canScrollStart = maxScroll > 1 && logicalStart > 1;
    const canScrollEnd = maxScroll > 1 && maxScroll - logicalStart > 1;

    if (canScrollStart) {
      el.dataset.scrollStart = 'true';
    } else {
      delete el.dataset.scrollStart;
    }
    if (canScrollEnd) {
      el.dataset.scrollEnd = 'true';
    } else {
      delete el.dataset.scrollEnd;
    }
  }, []);

  const ensureTabVisible = useCallback((tabEl: HTMLElement | null) => {
    const listEl = listRef.current;
    if (!listEl || !tabEl) return;
    if (listEl.scrollWidth <= listEl.clientWidth + 1) return;

    const listRect = listEl.getBoundingClientRect();
    const tabRect = tabEl.getBoundingClientRect();
    const guard = 24;
    if (tabRect.left < listRect.left + guard || tabRect.right > listRect.right - guard) {
      const reduced =
        typeof window !== 'undefined' &&
        Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
      tabEl.scrollIntoView({
        block: 'nearest',
        inline: 'nearest',
        behavior: reduced ? 'auto' : 'smooth',
      });
    }
  }, []);

  useLayoutEffect(() => {
    syncScrollEdges();
  }, [syncScrollEdges]);

  useEffect(() => {
    const el = listRef.current;
    if (!el) return;
    let disposed = false;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncScrollEdges();
          })
        : null;

    const observeAll = () => {
      if (!ro) return;
      ro.disconnect();
      ro.observe(el);
      for (const tab of el.querySelectorAll<HTMLElement>('[role="tab"]')) {
        ro.observe(tab);
      }
    };
    observeAll();

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver((records) => {
            let childChanged = false;
            for (const r of records) {
              if (r.type === 'childList') {
                childChanged = true;
              } else if (
                r.type === 'attributes' &&
                r.target instanceof HTMLElement &&
                r.target.getAttribute('role') === 'tab' &&
                (r.target.hasAttribute('data-active') ||
                  r.target.getAttribute('aria-selected') === 'true')
              ) {
                ensureTabVisible(r.target);
              }
            }
            if (childChanged) {
              observeAll();
            }
            syncScrollEdges();
          })
        : null;

    mo?.observe(el, {
      attributes: true,
      attributeFilter: ['data-active', 'aria-selected'],
      subtree: true,
      childList: true,
    });

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) {
          syncScrollEdges();
        }
      });
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      mo?.disconnect();
    };
  }, [syncScrollEdges, ensureTabVisible]);

  return (
    <BaseTabs.List
      ref={listRef}
      activateOnFocus={resolvedActivateOnFocus}
      data-variant="line"
      onScroll={(event) => {
        syncScrollEdges();
        onScroll?.(event);
      }}
      onFocus={(event) => {
        if (event.target instanceof HTMLElement && event.target.getAttribute('role') === 'tab') {
          ensureTabVisible(event.target);
        }
        onFocus?.(event);
      }}
      className={cn(
        'ol-tabs-scroll relative flex max-w-full flex-nowrap items-center gap-0.5 overflow-x-auto overscroll-x-contain pt-1',
        className,
      )}
      {...props}
    >
      {children}
      {!hasExplicitIndicator && <TabsIndicator />}
    </BaseTabs.List>
  );
}

export interface TabsTriggerProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseTabs.Tab>, 'className'> {
  icon?: ReactNode;
  badge?: ReactNode;
  className?: string;
}

export function TabsTrigger({ icon, badge, className, children, ...props }: TabsTriggerProps) {
  return (
    <BaseTabs.Tab
      className={cn(
        'ol-tab-trigger group/tab relative z-10 inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap px-0.5 pb-1.5 text-sm font-medium tracking-[-0.005em] text-fg-muted outline-none select-none scroll-mx-8',
        'transition-colors duration-[var(--ol-duration-fast)] ease-standard',
        'hover:text-fg data-[active]:text-fg',
        'focus-visible:-outline-offset-2',
        'disabled:pointer-events-none disabled:opacity-45 data-[disabled]:pointer-events-none data-[disabled]:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45',
        className,
      )}
      {...props}
    >
      <span className="ol-tab-pill inline-flex items-center justify-center gap-1.5 rounded-full px-3 py-1.5">
        {icon !== undefined && icon !== null && (
          <span
            aria-hidden="true"
            className="ol-tab-icon inline-flex shrink-0 items-center text-fg-subtle transition-colors duration-[var(--ol-duration-fast)] group-hover/tab:text-fg-muted group-data-[active]/tab:text-fg [&_svg]:size-4"
          >
            {icon}
          </span>
        )}
        <span className="ol-tab-label inline-flex items-center gap-1.5">{children}</span>
        {badge !== undefined && badge !== null && (
          <span className="ol-tab-badge inline-flex items-center justify-center rounded-full bg-fill-subtle px-1.5 py-0.5 text-[11px] leading-none font-medium text-fg-muted tabular-nums">
            {badge}
          </span>
        )}
      </span>
    </BaseTabs.Tab>
  );
}

export interface TabsIndicatorProps
  extends Omit<
    ComponentPropsWithoutRef<typeof BaseTabs.Indicator>,
    'className' | 'renderBeforeHydration'
  > {
  className?: string;
}

export function TabsIndicator({ className, ...props }: TabsIndicatorProps) {
  const indicatorRef = useRef<HTMLSpanElement | null>(null);
  const readyRafRef = useRef<number>(0);

  const syncIndicator = useCallback((instant: boolean) => {
    const indicatorEl = indicatorRef.current;
    if (!indicatorEl) return;
    const listEl = indicatorEl.closest<HTMLElement>('[role="tablist"]');
    if (!listEl) return;

    const activeTab = listEl.querySelector<HTMLElement>(
      '[role="tab"][data-active], [role="tab"][aria-selected="true"]',
    );
    if (!activeTab) {
      delete indicatorEl.dataset.ready;
      return;
    }

    const listRect = listEl.getBoundingClientRect();
    const tabRect = activeTab.getBoundingClientRect();
    const scaleX = listEl.offsetWidth > 0 ? listRect.width / listEl.offsetWidth : 1;
    const safeScaleX = Number.isFinite(scaleX) && scaleX > 0.01 ? scaleX : 1;

    const rawWidth = tabRect.width / safeScaleX;
    if (rawWidth <= 0) return;

    const rawX =
      (tabRect.left - listRect.left) / safeScaleX + listEl.scrollLeft - listEl.clientLeft;

    if (instant) {
      indicatorEl.dataset.animate = 'false';
    }

    indicatorEl.style.setProperty('--ol-tab-indicator-x', `${rawX}px`);
    indicatorEl.style.setProperty('--ol-tab-indicator-scale-x', `${rawWidth}`);

    if (indicatorEl.dataset.ready !== 'true' || instant) {
      indicatorEl.dataset.ready = 'true';
      if (readyRafRef.current) {
        window.cancelAnimationFrame(readyRafRef.current);
      }
      readyRafRef.current = window.requestAnimationFrame(() => {
        readyRafRef.current = 0;
        if (indicatorRef.current) {
          indicatorRef.current.dataset.animate = 'true';
        }
      });
    }
  }, []);

  useLayoutEffect(() => {
    syncIndicator(true);
  }, [syncIndicator]);

  useEffect(() => {
    const indicatorEl = indicatorRef.current;
    if (!indicatorEl) return;
    const listEl = indicatorEl.closest<HTMLElement>('[role="tablist"]');
    if (!listEl) return;
    let disposed = false;

    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            syncIndicator(true);
          })
        : null;

    const observeSiblings = () => {
      if (!ro) return;
      ro.disconnect();
      ro.observe(listEl);
      for (const tab of listEl.querySelectorAll<HTMLElement>('[role="tab"]')) {
        ro.observe(tab);
      }
    };
    observeSiblings();

    const mo =
      typeof MutationObserver !== 'undefined'
        ? new MutationObserver((records) => {
            let childChanged = false;
            for (const record of records) {
              if (record.type === 'childList') {
                childChanged = true;
              }
            }
            if (childChanged) {
              observeSiblings();
            }
            syncIndicator(false);
          })
        : null;

    mo?.observe(listEl, {
      attributes: true,
      attributeFilter: ['data-active', 'aria-selected'],
      subtree: true,
      childList: true,
    });

    if (typeof document !== 'undefined' && document.fonts?.ready) {
      void document.fonts.ready.then(() => {
        if (!disposed) {
          syncIndicator(true);
        }
      });
    }

    return () => {
      disposed = true;
      ro?.disconnect();
      mo?.disconnect();
      if (readyRafRef.current) {
        window.cancelAnimationFrame(readyRafRef.current);
        readyRafRef.current = 0;
      }
    };
  }, [syncIndicator]);

  return (
    <BaseTabs.Indicator
      ref={indicatorRef}
      renderBeforeHydration={false}
      aria-hidden="true"
      data-animate="false"
      className={cn(
        'ol-tab-indicator pointer-events-none absolute inset-be-0 left-0 z-20 h-0.5 w-px origin-left',
        className,
      )}
      {...props}
    />
  );
}

export interface TabsStableStackProps extends ComponentPropsWithoutRef<'div'> {}

/**
 * CSS Grid `1 / 1` height-reservation container for mutually exclusive panels.
 * Automatically locks height to the tallest child so switching panels causes `0px` vertical jump.
 */
export function TabsStableStack({ className, children, ...props }: TabsStableStackProps) {
  return (
    <TabsStableStackContext.Provider value={true}>
      <div data-ol-stable-stack="true" className={cn('ol-tabs-stable-grid', className)} {...props}>
        {children}
      </div>
    </TabsStableStackContext.Provider>
  );
}

export type TabsPanelsProps = TabsStableStackProps;

/**
 * Explicit height-stabilized container for `<TabsContent>` elements inside `<Tabs>`.
 */
export function TabsPanels({ className, ...props }: TabsPanelsProps) {
  return <TabsStableStack className={className} {...props} />;
}

export interface TabsStableItemProps extends ComponentPropsWithoutRef<'div'> {
  active: boolean;
}

/**
 * Individual peer panel inside `<TabsStableStack>` for non-Tabs mode switches
 * (e.g. `SegmentedControl`-driven forms). Inactive panels stay mounted in the
 * `1 / 1` grid cell with `inert`, `aria-hidden`, and `visibility: hidden`.
 */
export function TabsStableItem({ active, className, ...props }: TabsStableItemProps) {
  return (
    <div
      inert={!active || undefined}
      aria-hidden={!active || undefined}
      data-ol-panel-active={active ? 'true' : undefined}
      data-ol-stable-hidden={!active ? 'true' : undefined}
      data-active={active ? '' : undefined}
      className={cn('ol-tabs-stable-panel', className)}
      {...props}
    />
  );
}

export interface TabsContentProps
  extends Omit<ComponentPropsWithoutRef<typeof BaseTabs.Panel>, 'className'> {
  /** Overrides parent `<Tabs stabilizeHeight>` or `<TabsPanels>` height reservation. */
  stabilizeHeight?: boolean;
  className?: string;
}

export function TabsContent({
  stabilizeHeight,
  keepMounted,
  render,
  className,
  ...props
}: TabsContentProps) {
  const rootConfig = useContext(TabsConfigContext);
  const inStableStack = useContext(TabsStableStackContext);
  const resolvedStabilize = stabilizeHeight ?? (rootConfig.stabilizeHeight || inStableStack);

  if (!resolvedStabilize) {
    return (
      <BaseTabs.Panel
        keepMounted={keepMounted}
        render={render}
        className={cn('pt-4 outline-none focus-visible:-outline-offset-2', className)}
        {...props}
      />
    );
  }

  return (
    <BaseTabs.Panel
      keepMounted={keepMounted ?? true}
      render={
        typeof render === 'function'
          ? (panelProps, state) => {
              const { hidden: _hidden, ...restPanelProps } = panelProps;
              const isInactive =
                state.hidden || state.transitionStatus === 'ending' || Boolean(panelProps.inert);
              return render(
                {
                  ...restPanelProps,
                  'aria-hidden': isInactive ? true : undefined,
                  ...({
                    'data-ol-panel-active': !isInactive ? 'true' : undefined,
                    'data-ol-stable-hidden': isInactive ? 'true' : undefined,
                  } as Record<string, string | undefined>),
                },
                state,
              );
            }
          : render !== undefined
            ? render
            : (panelProps, state) => {
                const { hidden: _hidden, ...restPanelProps } = panelProps;
                const isInactive =
                  state.hidden || state.transitionStatus === 'ending' || Boolean(panelProps.inert);
                return (
                  <div
                    {...restPanelProps}
                    aria-hidden={isInactive ? true : undefined}
                    data-ol-panel-active={!isInactive ? 'true' : undefined}
                    data-ol-stable-hidden={isInactive ? 'true' : undefined}
                  />
                );
              }
      }
      className={cn(
        'ol-tabs-stable-panel pt-4 outline-none focus-visible:-outline-offset-2',
        className,
      )}
      {...props}
    />
  );
}
