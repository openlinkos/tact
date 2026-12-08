import { Menu, PanelLeftClose, PanelLeftOpen, X } from 'lucide-react';
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useState,
} from 'react';
import { cn } from '@/lib/utils';

export type AppShellHosting = 'standalone' | 'embedded';

interface AppShellContextValue {
  hosting: AppShellHosting;
  sidebarCollapsed: boolean;
  setSidebarCollapsed: (collapsed: boolean) => void;
  toggleSidebar: () => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
}

const AppShellContext = createContext<AppShellContextValue>({
  hosting: 'standalone',
  sidebarCollapsed: false,
  setSidebarCollapsed: () => {},
  toggleSidebar: () => {},
  mobileNavOpen: false,
  setMobileNavOpen: () => {},
});

export function useAppShell(): AppShellContextValue {
  return useContext(AppShellContext);
}

export interface AppShellProps extends HTMLAttributes<HTMLDivElement> {
  hosting?: AppShellHosting;
  sidebarCollapsed?: boolean;
  defaultSidebarCollapsed?: boolean;
  onSidebarCollapsedChange?: (collapsed: boolean) => void;
  mobileNavOpen?: boolean;
  onMobileNavOpenChange?: (open: boolean) => void;
  skipToContentLabel?: string;
  mainId?: string;
}

export function AppShell({
  hosting = 'standalone',
  sidebarCollapsed: controlledCollapsed,
  defaultSidebarCollapsed = false,
  onSidebarCollapsedChange,
  mobileNavOpen: controlledMobileOpen,
  onMobileNavOpenChange,
  skipToContentLabel = 'Skip to main content',
  mainId = 'ol-main-content',
  className,
  children,
  ...props
}: AppShellProps) {
  const [uncontrolledCollapsed, setUncontrolledCollapsed] = useState(defaultSidebarCollapsed);
  const [uncontrolledMobileOpen, setUncontrolledMobileOpen] = useState(false);

  const sidebarCollapsed = controlledCollapsed ?? uncontrolledCollapsed;
  const mobileNavOpen = controlledMobileOpen ?? uncontrolledMobileOpen;

  const setSidebarCollapsed = useCallback(
    (next: boolean) => {
      if (controlledCollapsed === undefined) {
        setUncontrolledCollapsed(next);
      }
      onSidebarCollapsedChange?.(next);
    },
    [controlledCollapsed, onSidebarCollapsedChange],
  );

  const toggleSidebar = useCallback(() => {
    setSidebarCollapsed(!sidebarCollapsed);
  }, [setSidebarCollapsed, sidebarCollapsed]);

  const setMobileNavOpen = useCallback(
    (next: boolean) => {
      if (controlledMobileOpen === undefined) {
        setUncontrolledMobileOpen(next);
      }
      onMobileNavOpenChange?.(next);
    },
    [controlledMobileOpen, onMobileNavOpenChange],
  );

  useEffect(() => {
    if (!mobileNavOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !event.isComposing) {
        setMobileNavOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [mobileNavOpen, setMobileNavOpen]);

  return (
    <AppShellContext.Provider
      value={{
        hosting,
        sidebarCollapsed,
        setSidebarCollapsed,
        toggleSidebar,
        mobileNavOpen,
        setMobileNavOpen,
      }}
    >
      <div
        data-ol-hosting={hosting}
        data-sidebar-collapsed={sidebarCollapsed ? 'true' : 'false'}
        className={cn(
          'ol-shell relative flex w-full bg-bg text-fg',
          hosting === 'standalone' ? 'min-h-dvh' : 'min-h-0 flex-1',
          className,
        )}
        {...props}
      >
        {hosting === 'standalone' && (
          <a
            href={`#${mainId}`}
            className="sr-only focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[var(--ol-z-modal)] focus:rounded-control focus:bg-surface focus:px-3 focus:py-2 focus:text-xs focus:font-medium focus:text-fg focus:shadow-md"
          >
            {skipToContentLabel}
          </a>
        )}
        {children}
      </div>
    </AppShellContext.Provider>
  );
}

export interface AppShellSidebarProps extends HTMLAttributes<HTMLElement> {
  header?: ReactNode;
  footer?: ReactNode;
  collapsible?: boolean;
  collapseLabel?: string;
  expandLabel?: string;
  closeDrawerLabel?: string;
  'aria-label'?: string;
}

export function AppShellSidebar({
  header,
  footer,
  collapsible = true,
  collapseLabel = 'Collapse sidebar',
  expandLabel = 'Expand sidebar',
  closeDrawerLabel = 'Close navigation',
  'aria-label': ariaLabel = 'Primary',
  className,
  children,
  ...props
}: AppShellSidebarProps) {
  const { sidebarCollapsed, toggleSidebar, mobileNavOpen, setMobileNavOpen } = useAppShell();

  return (
    <>
      <aside
        aria-label={ariaLabel}
        data-collapsed={sidebarCollapsed ? 'true' : 'false'}
        className={cn(
          'ol-shell-sidebar hidden shrink-0 flex-col border-e border-border bg-shell text-fg md:flex',
          'transition-[width] duration-[var(--ol-duration-normal)] ease-standard',
          sidebarCollapsed ? 'w-[var(--ol-size-rail)]' : 'w-[var(--ol-size-sidebar)]',
          className,
        )}
        {...props}
      >
        {(header || collapsible) && (
          <div className="flex h-[var(--ol-size-topbar)] shrink-0 items-center justify-between gap-2 border-b border-border px-3">
            {!sidebarCollapsed && <div className="min-w-0 flex-1 truncate">{header}</div>}
            {collapsible && (
              <button
                type="button"
                onClick={toggleSidebar}
                aria-label={sidebarCollapsed ? expandLabel : collapseLabel}
                aria-expanded={!sidebarCollapsed}
                className="ol-hit-expand mx-auto inline-flex size-7 shrink-0 items-center justify-center rounded-control text-fg-muted transition-colors duration-[var(--ol-duration-fast)] ease-standard hover:bg-fill-hover hover:text-fg cursor-pointer"
              >
                {sidebarCollapsed ? (
                  <PanelLeftOpen aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                ) : (
                  <PanelLeftClose aria-hidden="true" className="size-4 rtl:-scale-x-100" />
                )}
              </button>
            )}
          </div>
        )}
        <nav aria-label={ariaLabel} className="flex min-h-0 flex-1 flex-col overflow-y-auto p-2">
          {children}
        </nav>
        {footer && <div className="shrink-0 border-t border-border p-2">{footer}</div>}
      </aside>

      {mobileNavOpen && (
        <div className="fixed inset-0 z-[var(--ol-z-overlay)] flex md:hidden">
          <button
            type="button"
            aria-label={closeDrawerLabel}
            onClick={() => setMobileNavOpen(false)}
            className="fixed inset-0 bg-overlay"
          />
          <aside
            aria-label={ariaLabel}
            className="ol-shell-sidebar relative z-10 flex h-full w-[min(18rem,85vw)] flex-col border-e border-border bg-surface text-fg shadow-xl"
          >
            <div className="flex h-[var(--ol-size-topbar)] shrink-0 items-center justify-between gap-2 border-b border-border px-3">
              <div className="min-w-0 flex-1 truncate">{header}</div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label={closeDrawerLabel}
                className="ol-hit-expand inline-flex size-8 shrink-0 items-center justify-center rounded-control text-fg-muted hover:bg-fill-hover hover:text-fg cursor-pointer"
              >
                <X aria-hidden="true" className="size-4" />
              </button>
            </div>
            <nav
              aria-label={ariaLabel}
              className="flex min-h-0 flex-1 flex-col overflow-y-auto p-2"
            >
              {children}
            </nav>
            {footer && <div className="shrink-0 border-t border-border p-2">{footer}</div>}
          </aside>
        </div>
      )}
    </>
  );
}

export interface AppShellBodyProps extends HTMLAttributes<HTMLDivElement> {}

export function AppShellBody({ className, ...props }: AppShellBodyProps) {
  return <div className={cn('flex min-w-0 flex-1 flex-col', className)} {...props} />;
}

export interface AppShellHeaderProps extends HTMLAttributes<HTMLElement> {
  showMobileMenuButton?: boolean;
  openDrawerLabel?: string;
  glass?: boolean;
  start?: ReactNode;
  end?: ReactNode;
}

export function AppShellHeader({
  showMobileMenuButton = true,
  openDrawerLabel = 'Open navigation',
  glass = false,
  start,
  end,
  className,
  children,
  ...props
}: AppShellHeaderProps) {
  const { setMobileNavOpen } = useAppShell();

  return (
    <header
      className={cn(
        'ol-shell-header sticky top-0 z-[var(--ol-z-sticky)] flex h-[var(--ol-size-topbar)] shrink-0 items-center gap-3 border-b border-border px-4',
        glass ? 'ol-glass-clear' : 'bg-surface',
        className,
      )}
      {...props}
    >
      {showMobileMenuButton && (
        <button
          type="button"
          onClick={() => setMobileNavOpen(true)}
          aria-label={openDrawerLabel}
          className="ol-hit-expand inline-flex size-8 shrink-0 items-center justify-center rounded-control text-fg-muted hover:bg-fill-hover hover:text-fg md:hidden cursor-pointer"
        >
          <Menu aria-hidden="true" className="size-4" />
        </button>
      )}
      {start && <div className="flex min-w-0 items-center gap-2">{start}</div>}
      {children && <div className="flex min-w-0 flex-1 items-center gap-2">{children}</div>}
      {end && <div className="ms-auto flex shrink-0 items-center gap-2">{end}</div>}
    </header>
  );
}

export interface AppShellMainProps extends HTMLAttributes<HTMLElement> {
  fullWidth?: boolean;
}

export function AppShellMain({
  id = 'ol-main-content',
  fullWidth = false,
  className,
  children,
  ...props
}: AppShellMainProps) {
  return (
    <main
      id={id}
      tabIndex={-1}
      className={cn(
        'ol-shell-main @container/main min-w-0 flex-1 px-4 py-6 outline-none sm:px-6 lg:px-8',
        className,
      )}
      {...props}
    >
      <div
        className={cn(
          'mx-auto flex w-full flex-col gap-6',
          !fullWidth && 'max-w-[var(--ol-size-content)]',
        )}
      >
        {children}
      </div>
    </main>
  );
}

export interface AppShellPageHeaderProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  title: ReactNode;
  description?: ReactNode;
  badge?: ReactNode;
  breadcrumb?: ReactNode;
  actions?: ReactNode;
}

export function AppShellPageHeader({
  title,
  description,
  badge,
  breadcrumb,
  actions,
  className,
  ...props
}: AppShellPageHeaderProps) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between',
        className,
      )}
      {...props}
    >
      <div className="flex min-w-0 flex-col gap-1 text-start">
        {breadcrumb && <div className="mb-1">{breadcrumb}</div>}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="m-0 text-xl font-semibold tracking-tight text-fg text-balance">{title}</h1>
          {badge}
        </div>
        {description && (
          <p className="m-0 max-w-2xl text-sm leading-relaxed text-fg-muted text-pretty">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex shrink-0 flex-wrap items-center gap-2 sm:ms-auto">{actions}</div>
      )}
    </header>
  );
}

export interface AppShellInspectorProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  open?: boolean;
  title?: ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  'aria-label'?: string;
}

export function AppShellInspector({
  open = true,
  title,
  onClose,
  closeLabel = 'Close inspector',
  'aria-label': ariaLabel = 'Inspector',
  className,
  children,
  ...props
}: AppShellInspectorProps) {
  if (!open) return null;

  return (
    <aside
      aria-label={ariaLabel}
      className={cn(
        'ol-shell-inspector flex w-full shrink-0 flex-col border-t border-border bg-surface text-fg lg:w-80 lg:border-s lg:border-t-0 xl:w-96',
        className,
      )}
      {...props}
    >
      {(title || onClose) && (
        <div className="flex h-[var(--ol-size-topbar)] shrink-0 items-center justify-between gap-2 border-b border-border px-4">
          {title && (
            <h2 className="m-0 truncate text-sm font-semibold tracking-[-0.01em] text-fg">
              {title}
            </h2>
          )}
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={closeLabel}
              className="ol-hit-expand ms-auto inline-flex size-7 shrink-0 items-center justify-center rounded-control text-fg-muted hover:bg-fill-hover hover:text-fg cursor-pointer"
            >
              <X aria-hidden="true" className="size-4" />
            </button>
          )}
        </div>
      )}
      <div className="min-h-0 flex-1 overflow-y-auto p-4">{children}</div>
    </aside>
  );
}
